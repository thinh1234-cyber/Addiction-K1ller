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

    // Desktop Settings Getters/Setters
    bool get_autostart() const { return autostart_; }
    void set_autostart(bool enable);

    bool get_toast_alerts() const { return toast_alerts_; }
    void set_toast_alerts(bool enable);

    bool get_strict_mode() const { return strict_mode_; }
    void set_strict_mode(bool enable);

    bool get_anti_double_counting() const { return anti_double_counting_; }
    void set_anti_double_counting(bool enable);

    int get_theme() const { return theme_; }
    void set_theme(int theme);

    int get_lang() const { return lang_; }
    void set_lang(int lang);

private:
    std::wstring config_path_;
    std::vector<std::wstring> blocked_apps_;

    bool autostart_;
    bool toast_alerts_;
    bool strict_mode_;
    bool anti_double_counting_;
    int theme_; // 0: Dark Slate, 1: Cappuccino Coffee, 2: Sakura Pink, 3: Cyberpunk Neon
    int lang_;  // 0: Tiếng Việt, 1: English

    std::wstring to_lower(std::wstring str) const;
    void ensure_directory_exists(const std::wstring& path);
    void apply_autostart_registry(bool enable);
};

#endif // CONFIG_HPP
