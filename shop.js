/* VELORA storefront behaviour. A concept: nothing is sent anywhere, and the
   bag lives in memory only, so a reload starts empty. */
(function () {
  "use strict";
  var CUR = "AED";
  var LIPSTICK_PRICE = 185;
  var bag = [];

  function money(v) {
    return CUR + " " + v.toLocaleString("en-US");
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  }

  /* ---------------- bag ---------------- */
  function total() {
    return bag.reduce(function (t, i) { return t + i.price * i.qty; }, 0);
  }

  function render() {
    var box = $("[data-cart-items]");
    if (!box) { return; }
    var n = bag.reduce(function (t, i) { return t + i.qty; }, 0);
    $$("[data-cart-count]").forEach(function (e) { e.textContent = n; });
    var tot = $("[data-cart-total]");
    if (tot) { tot.innerHTML = money(total()); }
    if (!bag.length) {
      box.innerHTML = '<p class="empty">Your bag is empty.</p>';
      return;
    }
    box.innerHTML = bag.map(function (i, k) {
      return '<div class="row"><img src="img/' + i.img + '" alt="">' +
        '<div><div class="n">' + i.name + "</div>" +
        '<div class="s">' + (i.shade ? i.shade + " &middot; " : "") +
        "Qty " + i.qty + "</div>" +
        '<button data-drop="' + k + '">Remove</button></div>' +
        "<div>" + money(i.price * i.qty) + "</div></div>";
    }).join("");
  }

  function add(name, price, img, shade) {
    var key = name + "|" + (shade || "");
    var hit = bag.filter(function (i) { return i.key === key; })[0];
    if (hit) {
      hit.qty += 1;
    } else {
      bag.push({
        key: key, name: name, price: price, img: img,
        shade: shade || "", qty: 1
      });
    }
    render();
    openCart(true);
  }

  /* ---------------- drawer ---------------- */
  function openCart(on) {
    var c = $("[data-cart]");
    var s = $("[data-scrim]");
    if (!c) { return; }
    c.classList.toggle("on", on);
    s.classList.toggle("on", on);
    document.body.style.overflow = on ? "hidden" : "";
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-cart-open]")) {
      e.preventDefault();
      openCart(true);
      return;
    }
    if (e.target.closest("[data-cart-close]") ||
        e.target.closest("[data-scrim]")) {
      openCart(false);
      return;
    }
    var drop = e.target.closest("[data-drop]");
    if (drop) {
      bag.splice(+drop.getAttribute("data-drop"), 1);
      render();
      return;
    }
    var a = e.target.closest("[data-add]");
    if (a) {
      e.preventDefault();
      add(a.getAttribute("data-add").replace(/&mdash;/g, "—"),
          +a.getAttribute("data-price"), a.getAttribute("data-img"), "");
      return;
    }
    var m = e.target.closest("[data-add-main]");
    if (m) {
      e.preventDefault();
      var sel = $(".swatches [aria-pressed=true]");
      var q = +$("[data-qty]").textContent || 1;
      var k;
      for (k = 0; k < q; k++) {
        add("The Lipstick", LIPSTICK_PRICE,
            sel ? sel.getAttribute("data-img") : "05_deep_burgundy.webp",
            sel ? sel.getAttribute("data-shade") : "");
      }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { openCart(false); unzoom(); }
  });

  /* ---------------- PDP: shade + gallery ---------------- */
  var stage = $("[data-stage]");

  function setText(sel, v) {
    var e = $(sel);
    if (e) { e.innerHTML = v; }
  }

  /* ---------------- PDP: gallery ---------------- */
  var stagebox = $("[data-stagebox]");
  var zoomBtn = $("[data-zoom]");
  var thumbList = function () { return $$(".thumbs button"); };

  function unzoom() {
    if (!stagebox) { return; }
    stagebox.classList.remove("on", "track");
    if (stage) { stage.style.transformOrigin = "50% 50%"; }
    if (zoomBtn) { zoomBtn.setAttribute("aria-pressed", "false"); }
  }

  var galN = document.querySelector("[data-gal-n]");
  if (galN) { galN.textContent = thumbList().length; }

  function galIndex() {
    var t = thumbList();
    for (var i = 0; i < t.length; i++) {
      if (t[i].getAttribute("aria-selected") === "true") { return i; }
    }
    return 0;
  }

  function showThumb(i) {
    var t = thumbList();
    if (!t.length) { return; }
    i = (i + t.length) % t.length;
    t.forEach(function (o, k) {
      o.setAttribute("aria-selected", k === i ? "true" : "false");
    });
    var inner = t[i].querySelector("img");
    if (stage) {
      stage.src = "img/" + t[i].getAttribute("data-img");
      if (inner && inner.alt) { stage.alt = inner.alt; }
    }
    setText("[data-gal-i]", String(i + 1));
    unzoom();
  }

  $$("[data-gal]").forEach(function (b) {
    b.addEventListener("click", function () {
      showThumb(galIndex() + parseInt(b.getAttribute("data-gal"), 10));
    });
  });

  var galRoot = $(".gallery");
  if (galRoot) {
    setText("[data-gal-n]", String(thumbList().length));
    galRoot.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") { showThumb(galIndex() - 1); e.preventDefault(); }
      if (e.key === "ArrowRight") { showThumb(galIndex() + 1); e.preventDefault(); }
    });
  }

  /* Magnifier. The origin follows the pointer so the zoom lands where the
     eye already is; the transition is dropped while tracking, since an
     eased transform only lags the cursor. */
  function setOrigin(e) {
    if (!stagebox || !stage) { return; }
    var r = stagebox.getBoundingClientRect();
    var x = ((e.clientX - r.left) / r.width) * 100;
    var y = ((e.clientY - r.top) / r.height) * 100;
    stage.style.transformOrigin =
      Math.max(0, Math.min(100, x)) + "% " + Math.max(0, Math.min(100, y)) + "%";
  }

  /* The page ships 900px renders; the magnifier wants ~1400. Swap in the
     bigger file the first time someone zooms, and only once it has loaded,
     so the stage never flashes an empty frame. */
  function loadHiRes() {
    var t = thumbList()[galIndex()];
    if (!t || !stage) { return; }
    var h = t.getAttribute("data-hi");
    if (!h || stage.getAttribute("src") === "img/" + h) { return; }
    var pre = new Image();
    pre.onload = function () {
      if (stagebox.classList.contains("on") && thumbList()[galIndex()] === t) {
        stage.src = "img/" + h;
      }
    };
    pre.src = "img/" + h;
  }

  if (zoomBtn && stagebox) {
    zoomBtn.addEventListener("click", function (e) {
      stagebox.classList.remove("track");
      var on = !stagebox.classList.contains("on");
      /* A keyboard press reports no coordinates; zoom to the centre. */
      if (on && e.clientX) { setOrigin(e); }
      if (!on && stage) { stage.style.transformOrigin = "50% 50%"; }
      stagebox.classList.toggle("on", on);
      zoomBtn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) { loadHiRes(); }
    });
    zoomBtn.addEventListener("pointermove", function (e) {
      if (!stagebox.classList.contains("on")) { return; }
      stagebox.classList.add("track");
      setOrigin(e);
    });
    zoomBtn.addEventListener("pointerleave", function () {
      stagebox.classList.remove("track");
      if (stagebox.classList.contains("on") && stage) {
        stage.style.transformOrigin = "50% 50%";
      }
    });
  }

  $$(".swatches button").forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".swatches button").forEach(function (o) {
        o.setAttribute("aria-pressed", o === b ? "true" : "false");
      });
      var nm = b.getAttribute("data-shade");
      if (stage) {
        stage.src = "img/" + b.getAttribute("data-img");
        stage.alt = "VELORA The Lipstick in " + nm;
      }
      setText("[data-shade-label]", nm);
      setText("[data-blurb]", b.getAttribute("data-blurb"));
      setText("[data-shade-name]",
              nm + ' &middot; <span data-shade-under>' +
              b.getAttribute("data-under") + "</span>");
      /* Thumb 0 is whichever shade is selected, so it has to follow the
         swatch - it used to be pinned to Deep Burgundy, which left no
         thumbnail selected at all once you picked anything else. */
      var first = thumbList()[0];
      if (first) {
        var fimg = first.querySelector("img");
        first.setAttribute("data-img", b.getAttribute("data-img"));
        if (b.getAttribute("data-hi")) {
          first.setAttribute("data-hi", b.getAttribute("data-hi"));
        }
        if (fimg) {
          fimg.src = "img/" + b.getAttribute("data-img");
          fimg.alt = b.getAttribute("data-shade");
        }
      }
      showThumb(0);
    });
  });

  thumbList().forEach(function (b, i) {
    b.addEventListener("click", function () { showThumb(i); });
  });

  /* ---------------- PDP: quantity ---------------- */
  $$("[data-q]").forEach(function (b) {
    b.addEventListener("click", function () {
      var el = $("[data-qty]");
      var v = Math.max(1, Math.min(9,
        (+el.textContent || 1) + (+b.getAttribute("data-q"))));
      el.textContent = v;
    });
  });

  /* ---------------- collection filters ---------------- */
  $$("[data-filter]").forEach(function (b) {
    b.addEventListener("click", function () {
      var f = b.getAttribute("data-filter");
      $$("[data-filter]").forEach(function (o) {
        o.setAttribute("aria-pressed", o === b ? "true" : "false");
      });
      var shown = 0;
      $$("[data-grid] .card").forEach(function (c) {
        var ok = f === "all" || c.getAttribute("data-band") === f;
        c.style.display = ok ? "" : "none";
        if (ok) { shown += 1; }
      });
      var n = $("[data-count]");
      if (n) { n.textContent = shown; }
    });
  });

  /* Deep-link a shade from the home rail: product.html#01_rosewood */
  if (location.hash) {
    var want = location.hash.slice(1) + ".webp";
    var hit = $$(".swatches button").filter(function (b) {
      return b.getAttribute("data-img") === want;
    })[0];
    if (hit) { hit.click(); }
  }

  render();
}());
