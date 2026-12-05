module.exports = (App) => {
  App.change_image = async (ox, comment = ``) => {
    if (!ox.arg) {
      App.process_feedback(ox.ctx, ox.data, `Correct format is --> ${App.prefix}${ox.cmd} [search term]`)
      return
    }

    // Direct links skip the search
    if (App.is_url(ox.arg)) {
      App.change_media(ox.ctx, {
        type: `image`,
        src: ox.arg,
        comment,
      })

      return
    }

    let query = encodeURIComponent(App.do_replacements(ox.ctx, ox.arg))
    let instance = App.db.config.fourget.replace(/\/+$/, ``)
    let scraper = encodeURIComponent(App.db.config.scraper)
    let url = `${instance}/api/v1/images?s=${query}&scraper=${scraper}`

    try {
      let res = await App.i.fetch(url)
      let json = await res.json()
      ox.ctx.image_results = json.image || []
      ox.ctx.image_p = 0
      App.next_image(ox, comment)
    }
    catch (err) {
      App.log(err.message, `error`)
    }
  }

  App.next_image = (ox, comment = ``) => {
    let results = ox.ctx.image_results || []
    let item = results[ox.ctx.image_p || 0]
    let src = item && item.source && item.source[0] && item.source[0].url

    if (!src) {
      App.process_feedback(ox.ctx, ox.data, `No more images.`)
      return
    }

    ox.ctx.image_p = (ox.ctx.image_p || 0) + 1

    App.change_media(ox.ctx, {
      type: `image`,
      src,
      comment: comment || item.title || ``,
    })
  }

  App.set_image_source = (ctx, src) => {
    ctx.current_image_source = src
  }
}
