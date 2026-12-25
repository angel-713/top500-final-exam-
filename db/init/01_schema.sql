CREATE TABLE IF NOT EXISTS staging_top500 (
    raw_rank VARCHAR(32), raw_list VARCHAR(64), raw_name VARCHAR(255),
    raw_site VARCHAR(255), raw_country VARCHAR(128), raw_continent VARCHAR(64),
    raw_region VARCHAR(128), raw_segment VARCHAR(128), raw_cores VARCHAR(64),
    raw_r_peak VARCHAR(64), raw_r_max VARCHAR(64)
);
CREATE TABLE IF NOT EXISTS lists (list_id INT AUTO_INCREMENT PRIMARY KEY, list_name VARCHAR(64) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS continents (continent_id INT AUTO_INCREMENT PRIMARY KEY, continent_name VARCHAR(64) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS countries (country_id INT AUTO_INCREMENT PRIMARY KEY, country_name VARCHAR(128) NOT NULL UNIQUE, continent_id INT NOT NULL, FOREIGN KEY (continent_id) REFERENCES continents(continent_id));
CREATE TABLE IF NOT EXISTS regions (region_id INT AUTO_INCREMENT PRIMARY KEY, region_name VARCHAR(128) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS sites (site_id INT AUTO_INCREMENT PRIMARY KEY, site_name VARCHAR(255) NOT NULL, country_id INT NOT NULL, region_id INT NOT NULL, UNIQUE KEY uq_site (site_name, country_id, region_id), FOREIGN KEY (country_id) REFERENCES countries(country_id), FOREIGN KEY (region_id) REFERENCES regions(region_id));
CREATE TABLE IF NOT EXISTS segments (segment_id INT AUTO_INCREMENT PRIMARY KEY, segment_name VARCHAR(128) NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS computers (computer_id INT AUTO_INCREMENT PRIMARY KEY, system_name VARCHAR(255) NOT NULL, site_id INT NOT NULL, segment_id INT NOT NULL, UNIQUE KEY uq_computer (system_name, site_id, segment_id), FOREIGN KEY (site_id) REFERENCES sites(site_id), FOREIGN KEY (segment_id) REFERENCES segments(segment_id));
CREATE TABLE IF NOT EXISTS rankings (list_id INT NOT NULL, computer_id INT NOT NULL, rank_num INT NOT NULL, cores BIGINT, r_peak DOUBLE, r_max DOUBLE, PRIMARY KEY (list_id, computer_id), FOREIGN KEY (list_id) REFERENCES lists(list_id), FOREIGN KEY (computer_id) REFERENCES computers(computer_id));
