#ifndef CONFIG_HPP
#define CONFIG_HPP

#include <string>
#include <vector>
#include <algorithm>
#include <fstream>
#include <windows.h>
#include <shlobj.h>

class ConfigManager {
public:
    ConfigManager();
    void load();
    void save();

    void add_blocked_app(const std::string& exe_name);
    void remove_blocked_app(const std::string& exe_name);
    bool is_blocked(const std::string& exe_name) const;

    const std::vector<std::string>& get_blocked_apps() const { return blocked_apps_; }
    std::string get_config_path() const { return config_path_; }

private:
    std::string config_path_;
    std::vector<std::string> blocked_apps_;

    std::string to_lower(std::string str) const;
    void ensure_directory_exists(const std::string& path);
};

#endif // CONFIG_HPP
