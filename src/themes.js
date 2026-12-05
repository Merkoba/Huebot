module.exports = (App) => {
  App.manage_themes = (ox) => {
    let args = ox.arg.split(` `)

    if (!args[0]) {
      ox.arg = args.slice(1).join(` `)
      App.list_themes(ox)
    }
    else if (args[0] === `add`) {
      ox.arg = args.slice(1).join(` `)
      App.add_theme(ox)
    }
    else if (args[0] === `remove`) {
      ox.arg = args.slice(1).join(` `)
      App.remove_theme(ox)
    }
    else if (args[0] === `random`) {
      App.apply_random_theme(ox.ctx)
      App.start_auto_theme_interval()
    }
    else if (args[0] === `rename`) {
      ox.arg = args.slice(1).join(` `)
      App.rename_theme(ox)
    }
    else if (args[0] === `clear`) {
      ox.arg = ``
      App.clear_themes(ox)
    }
    else if (args[0] === `help`) {
      App.process_feedback(ox.ctx, ox.data, `[name] or: add, remove, rename, clear`)
    }
    else {
      App.apply_theme(ox)
      App.start_auto_theme_interval()
    }
  }

  // Theme names are used as file names for backgrounds
  App.valid_theme_name = (name) => {
    return /^[\w-]+$/.test(name) && !(name in {})
  }

  App.find_theme_background = (name) => {
    try {
      for (let file of App.i.fs.readdirSync(App.backgrounds_path)) {
        if (App.i.path.parse(file).name === name) {
          return App.i.path.join(App.backgrounds_path, file)
        }
      }
    }
    catch (err) {
      // No backgrounds dir
    }

    return ``
  }

  App.delete_theme_background = (name) => {
    let file = App.find_theme_background(name)

    if (file) {
      try {
        App.i.fs.unlinkSync(file)
      }
      catch (err) {
        App.log(err.message, `error`)
      }
    }
  }

  // Build a full url for a room file reported by the server
  App.room_file_url = (ctx, src, dir = ``) => {
    if (App.is_url(src)) {
      return src
    }

    let base = App.db.config.server_address.replace(/\/+$/, ``)
    let parts = [base, `static/room`, encodeURIComponent(ctx.room_id)]

    if (dir) {
      parts.push(dir)
    }

    parts.push(src.replace(/^\/+/, ``))
    return parts.join(`/`)
  }

  App.add_theme = (ox) => {
    if (!ox.arg) {
      ox.arg = App.fill_word(App.db.themes)
    }

    if (!App.valid_theme_name(ox.arg)) {
      App.process_feedback(ox.ctx, ox.data, `Theme names can only have letters, numbers, - and _`)
      return false
    }

    if (!ox.ctx.background_color || !ox.ctx.text_color) {
      App.process_feedback(ox.ctx, ox.data, `Room colors are not known yet.`)
      return false
    }

    let obj = {}
    obj.background_color = ox.ctx.background_color
    obj.text_color = ox.ctx.text_color
    obj.background = ox.ctx.background

    App.delete_theme_background(ox.arg)

    if (obj.background) {
      let bg_path = App.room_file_url(ox.ctx, obj.background)
      let bg_ext = App.i.path.extname(obj.background.split(/[?#]/)[0]).replace(/[^\w]/g, ``)

      if (bg_ext) {
        App.download({
          url: bg_path,
          path: `backgrounds/${ox.arg}.${bg_ext}`,
          on_finish: () => {
            // Success
          },
          on_error: (err) => {
            App.log(err)
          },
        })
      }
    }

    App.do_theme_save(ox, obj)
  }

  App.do_theme_save = (ox, obj) => {
    App.db.themes[ox.arg] = obj

    App.save_file(`themes.json`, App.db.themes, () => {
      App.process_feedback(ox.ctx, ox.data, `Theme "${ox.arg}" successfully added.`, true)
    })
  }

  App.remove_theme = (ox) => {
    if (!ox.arg) {
      ox.arg = App.last_theme
    }

    if (!ox.arg) {
      App.process_feedback(ox.ctx, ox.data, `Correct format is --> ${App.prefix}${ox.cmd} remove [name]`)
      return false
    }

    if (!Object.hasOwn(App.db.themes, ox.arg)) {
      App.process_feedback(ox.ctx, ox.data, `Theme "${ox.arg}" doesn't exist.`)
      return false
    }

    delete App.db.themes[ox.arg]
    App.delete_theme_background(ox.arg)

    App.save_file(`themes.json`, App.db.themes, () => {
      App.process_feedback(ox.ctx, ox.data, `Theme "${ox.arg}" successfully removed.`, true)
    })
  }

  App.rename_theme = (ox) => {
    let split = ox.arg.split(` `)
    let old_name = split[0]
    let new_name = split[1]

    if (!ox.arg || (split.length !== 2)) {
      App.process_feedback(ox.ctx, ox.data, `Correct format is --> ${App.prefix}${ox.cmd} rename [old_name] [new_name]`)
      return false
    }

    if (!Object.hasOwn(App.db.themes, old_name)) {
      App.process_feedback(ox.ctx, ox.data, `Theme "${old_name}" doesn't exist.`)
      return false
    }

    if (!App.valid_theme_name(new_name)) {
      App.process_feedback(ox.ctx, ox.data, `Theme names can only have letters, numbers, - and _`)
      return false
    }

    if (App.db.themes[new_name] !== undefined) {
      App.process_feedback(ox.ctx, ox.data, `Theme "${new_name}" already exists.`)
      return false
    }

    App.db.themes[new_name] = App.db.themes[old_name]
    delete App.db.themes[old_name]

    let bg = App.find_theme_background(old_name)

    if (bg) {
      try {
        let ext = App.i.path.extname(bg)
        App.i.fs.renameSync(bg, App.i.path.join(App.backgrounds_path, `${new_name}${ext}`))
      }
      catch (err) {
        App.log(err.message, `error`)
      }
    }

    if (App.last_theme === old_name) {
      App.last_theme = new_name
    }

    App.save_file(`themes.json`, App.db.themes, () => {
      App.process_feedback(ox.ctx, ox.data, `Theme "${old_name}" successfully renamed to "${new_name}".`, true)
    })
  }

  App.apply_theme = (ox) => {
    if (!App.is_admin_or_op(ox.ctx.role)) {
      App.process_feedback(ox.ctx, ox.data, `I need to be an op or admin to change the theme.`)
      return false
    }

    if (!ox.arg) {
      App.process_feedback(ox.ctx, ox.data, `Correct format is --> ${App.prefix}${ox.cmd} [name]`)
      return false
    }

    let key = ox.arg
    let obj = Object.hasOwn(App.db.themes, key) ? App.db.themes[key] : undefined

    if (obj) {
      App.apply_theme_obj(ox.ctx, key, obj)
    }
    else {
      App.process_feedback(ox.ctx, ox.data, `Theme "${ox.arg}" doesn't exist.`)
    }
  }

  App.apply_theme_obj = (ctx, key, obj) => {
    if (!obj || !obj.background_color || !obj.text_color) {
      return
    }

    App.last_theme = key
    obj.background_color = App.no_space(obj.background_color)
    obj.text_color = App.no_space(obj.text_color)

    if (!obj.background_color || !obj.text_color) {
      return
    }

    if (obj.background_color.startsWith(`rgb`)) {
      obj.background_color = App.rgb_to_hex(obj.background_color)
    }

    if (obj.text_color.startsWith(`rgb`)) {
      obj.text_color = App.rgb_to_hex(obj.text_color)
    }

    if (!obj.background_color || !obj.text_color) {
      return
    }

    App.socket_emit(ctx, `send_notification`, {
      message: `Theme: ${key}`,
    })

    if (obj.background_color !== ctx.background_color) {
      App.socket_emit(ctx, `change_background_color`, {
        color: obj.background_color,
      })
    }

    if (obj.text_color !== ctx.text_color) {
      App.socket_emit(ctx, `change_text_color`, {
        color: obj.text_color,
      })
    }

    let bg_path = App.find_theme_background(key)

    if (bg_path) {
      App.upload_background(ctx, bg_path)
    }
    else {
      App.clear_background(ctx)
    }
  }

  App.list_themes = (ox) => {
    let sort_mode = `random`

    if (ox.arg) {
      sort_mode = `sort`
    }

    let s = App.list_items({
      data: App.db.themes,
      filter: ox.arg,
      append: `,`,
      sort_mode,
      whisperify: `${App.prefix}themes `,
    })

    if (!s) {
      s = `No themes found.`
    }

    App.process_feedback(ox.ctx, ox.data, s)
  }

  App.clear_themes = (ox) => {
    if (!App.is_protected_admin(ox.data.username)) {
      return false
    }

    for (let name in App.db.themes) {
      App.delete_theme_background(name)
    }

    App.db.themes = {}
    App.last_theme = ``

    App.save_file(`themes.json`, App.db.themes, () => {
      App.process_feedback(ox.ctx, ox.data, `Themes list successfully cleared.`, true)
    })
  }

  App.apply_random_theme = (ctx) => {
    let keys = Object.keys(App.db.themes)

    if (keys.length < 2) {
      return
    }

    if (App.last_theme) {
      keys = keys.filter(x => x !== App.last_theme)
    }

    let index = App.get_random_int(0, keys.length - 1)
    let next_key = keys[index]
    let obj = App.db.themes[next_key]
    App.apply_theme_obj(ctx, next_key, obj)
  }

  // Change theme every x minutes
  App.start_auto_theme_interval = () => {
    clearInterval(App.auto_theme_interval)

    if (!App.db.config.auto_theme || !App.db.config.auto_theme_delay) {
      return
    }

    let mins = App.db.config.auto_theme_delay
    let delay = mins * 1000 * 60

    if (isNaN(delay)) {
      App.log(`Auto theme delay is not a number`)
      return
    }

    App.auto_theme_interval = setInterval(() => {
      if (Object.keys(App.connected_rooms).length === 0) {
        return
      }

      for (let key in App.connected_rooms) {
        let ctx = App.connected_rooms[key].context
        App.apply_random_theme(ctx)
      }
    }, delay)

    App.log(`Auto Theme: ${mins} mins`)
  }

  App.set_theme = (ctx, data) => {
    ctx.background_color = data.background_color
    ctx.text_color_mode = data.text_color_mode
    ctx.text_color = data.text_color
  }

  App.clear_background = (ctx) => {
    App.socket_emit(ctx, `change_background_source`, {src: ``})
  }

  App.image_to_background = (ox) => {
    let image = ox.ctx.current_image_source

    if (!image) {
      return
    }

    if (!App.is_admin_or_op(ox.ctx.role)) {
      App.process_feedback(ox.ctx, ox.data, `I need to be an op or admin to change the background.`)
      return
    }

    let url = App.room_file_url(ox.ctx, image, `image`)

    App.download({
      url,
      tmp: image.split(/[?#]/)[0],
      on_finish: (path) => {
        App.upload_background(ox.ctx, path, true)
      },
      on_error: (err) => {
        App.log(err)
      },
    })
  }
}