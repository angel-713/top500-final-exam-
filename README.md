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
