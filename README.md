# TOP500 Final Exam Project

- Repo: https://github.com/angel-713/top500-final-exam-
- Run: `git clone https://github.com/angel-713/top500-final-exam- && cd top500-final-exam- && docker compose up --build`

```mermaid
erDiagram
    LISTS ||--o{ RANKINGS : includes
    CONTINENTS ||--o{ COUNTRIES : contains
    COUNTRIES ||--o{ SITES : hosts
    REGIONS ||--o{ SITES : covers
    SEGMENTS ||--o{ COMPUTERS : categorizes
    SITES ||--o{ COMPUTERS : locates
    COMPUTERS ||--o{ RANKINGS : achieves
    LISTS {
        int list_id PK
        string list_name
    }
    CONTINENTS {
        int continent_id PK
        string continent_name
    }
    COUNTRIES {
        int country_id PK
        string country_name
        int continent_id FK
    }
    REGIONS {
        int region_id PK
        string region_name
    }
    SITES {
        int site_id PK
        string site_name
        int country_id FK
        int region_id FK
    }
    SEGMENTS {
        int segment_id PK
        string segment_name
    }
    COMPUTERS {
        int computer_id PK
        string system_name
        int site_id FK
        int segment_id FK
    }
    RANKINGS {
        int list_id PK,FK
        int computer_id PK,FK
        int rank_num
        bigint cores
        double r_peak
    }
## SQL Schema & ETL (MySQL 8.0)

```sql
-- 1. 建立暫存表：承接 data/data.tsv 原始欄位（Extract 階段）
CREATE TABLE IF NOT EXISTS staging_top500 (
    raw_rank VARCHAR(32),
    raw_list VARCHAR(64),
    raw_name VARCHAR(255),
    raw_site VARCHAR(255),
    raw_country VARCHAR(128),
    raw_continent VARCHAR(64),
    raw_region VARCHAR(128),
    raw_segment VARCHAR(128),
    raw_cores VARCHAR(64),
    raw_r_peak VARCHAR(64),
    raw_r_max VARCHAR(64)
);

-- 2. 建立榜單維度表（3NF：消除重複榜單名稱）
CREATE TABLE IF NOT EXISTS lists (
    list_id INT AUTO_INCREMENT PRIMARY KEY,
    list_name VARCHAR(64) NOT NULL UNIQUE
);

-- 3. 建立大洲維度表（3NF：獨立大洲主鍵）
CREATE TABLE IF NOT EXISTS continents (
    continent_id INT AUTO_INCREMENT PRIMARY KEY,
    continent_name VARCHAR(64) NOT NULL UNIQUE
);

-- 4. 建立國家維度表（3NF：國家關聯大洲，避免傳遞相依）
CREATE TABLE IF NOT EXISTS countries (
    country_id INT AUTO_INCREMENT PRIMARY KEY,
    country_name VARCHAR(128) NOT NULL UNIQUE,
    continent_id INT NOT NULL,
    FOREIGN KEY (continent_id) REFERENCES continents(continent_id)
);

-- 5. 建立區域維度表（3NF：獨立 Region 主鍵）
CREATE TABLE IF NOT EXISTS regions (
    region_id INT AUTO_INCREMENT PRIMARY KEY,
    region_name VARCHAR(128) NOT NULL UNIQUE
);

-- 6. 建立站點維度表（3NF：以國家與區域外鍵關聯站點）
CREATE TABLE IF NOT EXISTS sites (
    site_id INT AUTO_INCREMENT PRIMARY KEY,
    site_name VARCHAR(255) NOT NULL,
    country_id INT NOT NULL,
    region_id INT NOT NULL,
    UNIQUE KEY uq_site (site_name, country_id, region_id),
    FOREIGN KEY (country_id) REFERENCES countries(country_id),
    FOREIGN KEY (region_id) REFERENCES regions(region_id)
);

-- 7. 建立 Segment 維度表（3NF：獨立 Segment 主鍵）
CREATE TABLE IF NOT EXISTS segments (
    segment_id INT AUTO_INCREMENT PRIMARY KEY,
    segment_name VARCHAR(128) NOT NULL UNIQUE
);

-- 8. 建立超級電腦主檔表（3NF：拆出機台、站點與 Segment 關聯）
CREATE TABLE IF NOT EXISTS computers (
    computer_id INT AUTO_INCREMENT PRIMARY KEY,
    system_name VARCHAR(255) NOT NULL,
    site_id INT NOT NULL,
    segment_id INT NOT NULL,
    UNIQUE KEY uq_computer (system_name, site_id, segment_id),
    FOREIGN KEY (site_id) REFERENCES sites(site_id),
    FOREIGN KEY (segment_id) REFERENCES segments(segment_id)
);

-- 9. 建立榜單排名事實表（儲存各期榜單的排名、核心數與效能指標）
CREATE TABLE IF NOT EXISTS rankings (
    list_id INT NOT NULL,
    computer_id INT NOT NULL,
    rank_num INT NOT NULL,
    cores BIGINT,
    r_peak DOUBLE,
    r_max DOUBLE,
    PRIMARY KEY (list_id, computer_id),
    FOREIGN KEY (list_id) REFERENCES lists(list_id),
    FOREIGN KEY (computer_id) REFERENCES computers(computer_id)
);

-- 10. Transform & Load：抽取不重複榜單至 lists
INSERT IGNORE INTO lists (list_name)
SELECT DISTINCT TRIM(raw_list)
FROM staging_top500
WHERE raw_list IS NOT NULL AND TRIM(raw_list) <> '';

-- 11. Transform & Load：抽取不重複大洲至 continents
INSERT IGNORE INTO continents (continent_name)
SELECT DISTINCT TRIM(raw_continent)
FROM staging_top500
WHERE raw_continent IS NOT NULL AND TRIM(raw_continent) <> '';

-- 12. Transform & Load：對應大洲外鍵後載入不重複國家至 countries
INSERT IGNORE INTO countries (country_name, continent_id)
SELECT DISTINCT TRIM(s.raw_country), c.continent_id
FROM staging_top500 s
JOIN continents c ON c.continent_name = TRIM(s.raw_continent)
WHERE s.raw_country IS NOT NULL AND TRIM(s.raw_country) <> '';

-- 13. Transform & Load：抽取不重複區域至 regions
INSERT IGNORE INTO regions (region_name)
SELECT DISTINCT TRIM(raw_region)
FROM staging_top500
WHERE raw_region IS NOT NULL AND TRIM(raw_region) <> '';

-- 14. Transform & Load：對應國家與區域外鍵後載入不重複站點至 sites
INSERT IGNORE INTO sites (site_name, country_id, region_id)
SELECT DISTINCT TRIM(s.raw_site), co.country_id, r.region_id
FROM staging_top500 s
JOIN countries co ON co.country_name = TRIM(s.raw_country)
JOIN regions r ON r.region_name = TRIM(s.raw_region)
WHERE s.raw_site IS NOT NULL AND TRIM(s.raw_site) <> '';

-- 15. Transform & Load：抽取不重複 Segment 至 segments
INSERT IGNORE INTO segments (segment_name)
SELECT DISTINCT TRIM(raw_segment)
FROM staging_top500
WHERE raw_segment IS NOT NULL AND TRIM(raw_segment) <> '';

-- 16. Transform & Load：對應站點與 Segment 外鍵後載入不重複電腦至 computers
INSERT IGNORE INTO computers (system_name, site_id, segment_id)
SELECT DISTINCT TRIM(s.raw_name), si.site_id, seg.segment_id
FROM staging_top500 s
JOIN countries co ON co.country_name = TRIM(s.raw_country)
JOIN regions r ON r.region_name = TRIM(s.raw_region)
JOIN sites si
  ON si.site_name = TRIM(s.raw_site)
 AND si.country_id = co.country_id
 AND si.region_id = r.region_id
JOIN segments seg ON seg.segment_name = TRIM(s.raw_segment)
WHERE s.raw_name IS NOT NULL AND TRIM(s.raw_name) <> '';

-- 17. Transform & Load：清洗千分位逗號與型別後寫入 rankings（Load 階段）
INSERT IGNORE INTO rankings (list_id, computer_id, rank_num, cores, r_peak, r_max)
SELECT
    l.list_id,
    comp.computer_id,
    CAST(REPLACE(TRIM(s.raw_rank), ',', '') AS UNSIGNED),
    CAST(NULLIF(REPLACE(TRIM(s.raw_cores), ',', ''), '') AS UNSIGNED),
    CAST(NULLIF(REPLACE(TRIM(s.raw_r_peak), ',', ''), '') AS DOUBLE),
    CAST(NULLIF(REPLACE(TRIM(s.raw_r_max), ',', ''), '') AS DOUBLE)
FROM staging_top500 s
JOIN lists l ON l.list_name = TRIM(s.raw_list)
JOIN countries co ON co.country_name = TRIM(s.raw_country)
JOIN regions r ON r.region_name = TRIM(s.raw_region)
JOIN sites si
  ON si.site_name = TRIM(s.raw_site)
 AND si.country_id = co.country_id
 AND si.region_id = r.region_id
JOIN segments seg ON seg.segment_name = TRIM(s.raw_segment)
JOIN computers comp
  ON comp.system_name = TRIM(s.raw_name)
 AND comp.site_id = si.site_id
 AND comp.segment_id = seg.segment_id;

### 2. 順手在網頁版新增 2 個 SQL 檔案草稿（各 1 次 commit）

在瀏覽器倉庫首頁點 **Add file → Create new file**：
* `db/init/01_schema.sql`：放上面 `CREATE TABLE` 段落（commit：`feat(db): add 3NF schema SQL`）。
* `db/init/02_etl.sql`：放上面 `INSERT IGNORE` 段落（commit：`feat(db): add SQL ETL statements`）。

### 3. 確認課程頁與倉庫狀態

* 課程頁 `yo-1.ct.ntust.edu.tw` 已經顯示儲存成功，不用再重綁。
* `README.md` 的 Mermaid ER 圖也已經渲染正常。

* **完成驗證**：倉庫的 `Commits` 多出這幾筆，且 `README.md` 往下滑看得到 ER 圖與 SQL 區塊，手機階段就算收工。

之後到電腦時，只要 `git pull` 把這幾個檔拉下來，再補 `data/data.tsv`、`app/`（HTML + CSS + Express + HTMX + `Dockerfile`）與 `compose.yaml` 跑 `docker compose up --build` 即可。