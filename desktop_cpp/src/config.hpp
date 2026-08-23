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

    void add_blocked_app(const std::wstring& exe_name);
    void remove_blocked_app(const std::wstring& exe_name);
    bool is_blocked(const std::wstring& exe_name) const;

    const std::vector<std::wstring>& get_blocked_apps() const { return blocked_apps_; }
    std::wstring get_config_path() const { return config_path_; }

private:
    std::wstring config_path_;
    std::vector<std::wstring> blocked_apps_;

    std::wstring to_lower(std::wstring str) const;
    void ensure_directory_exists(const std::wstring& path);
};

#endif // CONFIG_HPP
