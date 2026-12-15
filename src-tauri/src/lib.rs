use tauri::{
    menu::{MenuBuilder, MenuItemBuilder, PredefinedMenuItem, SubmenuBuilder},
    Emitter, Manager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_store::Builder::default().build())
        .setup(|app| {
            let handle = app.handle();

            let new_item = MenuItemBuilder::with_id("file_new", "New")
                .accelerator("CmdOrCtrl+N")
                .build(handle)?;
            let open_item = MenuItemBuilder::with_id("file_open", "Open…")
                .accelerator("CmdOrCtrl+O")
                .build(handle)?;
            let save_item = MenuItemBuilder::with_id("file_save", "Save")
                .accelerator("CmdOrCtrl+S")
                .build(handle)?;
            let save_as_item = MenuItemBuilder::with_id("file_save_as", "Save As…")
                .accelerator("CmdOrCtrl+Shift+S")
                .build(handle)?;
            let pdf_item = MenuItemBuilder::with_id("file_save_pdf", "Save PDF As…")
                .accelerator("CmdOrCtrl+P")
                .build(handle)?;
            let print_item = MenuItemBuilder::with_id("file_print", "Print…").build(handle)?;
            let title_item =
                MenuItemBuilder::with_id("file_title_page", "Title Page…").build(handle)?;
            let close_item = MenuItemBuilder::with_id("file_close", "Close Tab")
                .accelerator("CmdOrCtrl+W")
                .build(handle)?;

            let file_menu = SubmenuBuilder::new(handle, "File")
                .item(&new_item)
                .item(&open_item)
                .separator()
                .item(&save_item)
                .item(&save_as_item)
                .separator()
                .item(&pdf_item)
                .item(&print_item)
                .item(&title_item)
                .separator()
                .item(&close_item)
                .build()?;

            let find_item = MenuItemBuilder::with_id("edit_find", "Find…")
                .accelerator("CmdOrCtrl+F")
                .build(handle)?;
            let scene_item = MenuItemBuilder::with_id("edit_goto_scene", "Go to Scene…")
                .accelerator("CmdOrCtrl+Shift+G")
                .build(handle)?;

            let edit_menu = SubmenuBuilder::new(handle, "Edit")
                .item(&PredefinedMenuItem::undo(handle, None)?)
                .item(&PredefinedMenuItem::redo(handle, None)?)
                .separator()
                .item(&PredefinedMenuItem::cut(handle, None)?)
                .item(&PredefinedMenuItem::copy(handle, None)?)
                .item(&PredefinedMenuItem::paste(handle, None)?)
                .item(&PredefinedMenuItem::select_all(handle, None)?)
                .separator()
                .item(&find_item)
                .item(&scene_item)
                .build()?;

            let theme_system = MenuItemBuilder::with_id("view_theme_system", "Theme: System")
                .build(handle)?;
            let theme_dark = MenuItemBuilder::with_id("view_theme_dark", "Theme: Dark")
                .build(handle)?;
            let theme_light = MenuItemBuilder::with_id("view_theme_light", "Theme: Light")
                .build(handle)?;
            let raw_item = MenuItemBuilder::with_id("view_toggle_raw", "Toggle Raw Fountain")
                .build(handle)?;

            let view_menu = SubmenuBuilder::new(handle, "View")
                .item(&theme_system)
                .item(&theme_dark)
                .item(&theme_light)
                .separator()
                .item(&raw_item)
                .build()?;

            let focus_item = MenuItemBuilder::with_id("focus_mode", "Focus Mode")
                .accelerator("CmdOrCtrl+Shift+F")
                .build(handle)?;
            let timer_item = MenuItemBuilder::with_id("focus_timer", "Start/Pause Timer")
                .accelerator("CmdOrCtrl+Shift+T")
                .build(handle)?;

            let focus_menu = SubmenuBuilder::new(handle, "Focus")
                .item(&focus_item)
                .item(&timer_item)
                .build()?;

            let menu = MenuBuilder::new(handle)
                .item(&file_menu)
                .item(&edit_menu)
                .item(&view_menu)
                .item(&focus_menu)
                .build()?;

            app.set_menu(menu)?;

            app.on_menu_event(move |app, event| {
                let id = event.id().0.as_str();
                if let Some(window) = app.get_webview_window("main") {
                    let _ = window.emit("slate://menu", id);
                }
            });

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running Slate");
}
