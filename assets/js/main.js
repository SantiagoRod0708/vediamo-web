/* ===========================================================
   VEDIAMO — interacciones del sitio
   - Menú móvil accesible
   - Temporadas activas por fecha (Rosca de Reyes / Pan de muerto)
   - Filtros de galería y lightbox con <dialog>
   - Formulario corto que arma un mensaje de WhatsApp
   Sin cookies, sin analítica y sin peticiones a terceros al cargar.
   =========================================================== */
(() => {
  "use strict";

  // Número de WhatsApp del negocio (formato internacional, solo dígitos).
  const WHATSAPP_NUMBER = "525664969747";
  const waUrl = (mensaje) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}`;

  // Temporadas: se activan solas dentro del rango de fecha indicado (mes 1-12 / día).
  // El rango puede cruzar el fin de año (ej. 1 de diciembre al 10 de enero).
  // Para publicar una temporada nueva: habilítala aquí y agrega su tarjeta con data-temporada="id".
  const TEMPORADAS = [
    { id: "rosca-reyes", habilitada: true,  inicio: { mes: 12, dia: 1 },  fin: { mes: 1,  dia: 10 } },
    { id: "pan-muerto",  habilitada: false, inicio: { mes: 9,  dia: 25 }, fin: { mes: 11, dia: 2  } }
  ];

  const enRango = (hoy, inicio, fin) => {
    const valor = (hoy.getMonth() + 1) * 100 + hoy.getDate();
    const desde = inicio.mes * 100 + inicio.dia;
    const hasta = fin.mes * 100 + fin.dia;
    return desde <= hasta ? valor >= desde && valor <= hasta : valor >= desde || valor <= hasta;
  };

  document.addEventListener("DOMContentLoaded", () => {
    // ---------- Año del footer ----------
    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());

    // ---------- Botón flotante de WhatsApp (móvil) ----------
    // Aparece al salir del hero para no tapar los CTA principales.
    const waFloat = document.querySelector(".wa-float");
    const hero = document.getElementById("top");
    if (waFloat) {
      if (hero) {
        const actualizarWaFloat = () => {
          waFloat.classList.toggle("is-visible", hero.getBoundingClientRect().bottom < 140);
        };
        window.addEventListener("scroll", actualizarWaFloat, { passive: true });
        window.addEventListener("resize", actualizarWaFloat);
        actualizarWaFloat();
      } else {
        waFloat.classList.add("is-visible");
      }
    }

    // ---------- Temporadas activas ----------
    const hoy = new Date();
    const activas = new Set(TEMPORADAS.filter((t) => t.habilitada && enRango(hoy, t.inicio, t.fin)).map((t) => t.id));
    const hayTemporada = activas.size > 0;

    document.querySelectorAll("[data-temporada]").forEach((el) => {
      el.hidden = !activas.has(el.getAttribute("data-temporada"));
    });
    document.querySelectorAll("[data-season-section]").forEach((el) => { el.hidden = !hayTemporada; });
    document.querySelectorAll("[data-nav-temporada], [data-filter-temporada], [data-season-card], [data-season-faq]").forEach((el) => {
      el.hidden = !hayTemporada;
    });
    document.querySelectorAll("[data-season-item]").forEach((el) => {
      el.hidden = !activas.has(el.getAttribute("data-season-item"));
    });

    const opcionTemporada = document.querySelector("[data-option-temporada]");
    if (opcionTemporada) {
      opcionTemporada.hidden = !hayTemporada;
      opcionTemporada.disabled = !hayTemporada;
    }

    // ---------- Menú móvil ----------
    const toggle = document.getElementById("navToggle");
    const links = document.getElementById("navLinks");
    const mqMovil = window.matchMedia("(max-width: 980px)");

    const setMenu = (abierto, { devolverFoco = false } = {}) => {
      if (!toggle || !links) return;
      links.classList.toggle("open", abierto);
      toggle.setAttribute("aria-expanded", String(abierto));
      toggle.setAttribute("aria-label", abierto ? "Cerrar menú de navegación" : "Abrir menú de navegación");
      if (devolverFoco) toggle.focus();
    };

    if (toggle && links) {
      toggle.addEventListener("click", () => {
        const abierto = toggle.getAttribute("aria-expanded") === "true";
        setMenu(!abierto);
      });

      links.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => setMenu(false));
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
          setMenu(false, { devolverFoco: true });
        }
      });

      document.addEventListener("click", (event) => {
        if (toggle.getAttribute("aria-expanded") !== "true") return;
        if (links.contains(event.target) || toggle.contains(event.target)) return;
        setMenu(false);
      });

      const alCambiarAncho = () => { if (!mqMovil.matches) setMenu(false); };
      if (typeof mqMovil.addEventListener === "function") mqMovil.addEventListener("change", alCambiarAncho);
      else if (typeof mqMovil.addListener === "function") mqMovil.addListener(alCambiarAncho);
    }

    // ---------- Filtros de galería ----------
    const galleryGrid = document.getElementById("galleryGrid");
    const galleryEmpty = document.getElementById("galleryEmpty");
    const filterBtns = Array.from(document.querySelectorAll(".filter-btn"));
    const galleryItems = galleryGrid ? Array.from(galleryGrid.querySelectorAll(".gallery-item")) : [];

    const applyFilter = (filtro) => {
      let visibles = 0;
      galleryItems.forEach((item) => {
        const bloqueadoPorTemporada = item.hasAttribute("data-season-item") &&
          !activas.has(item.getAttribute("data-season-item"));
        const coincide = filtro === "all" || item.getAttribute("data-category") === filtro;
        item.hidden = bloqueadoPorTemporada || !coincide;
        if (!item.hidden) visibles += 1;
      });
      if (galleryEmpty) galleryEmpty.hidden = visibles > 0;
      filterBtns.forEach((btn) => {
        btn.setAttribute("aria-pressed", String(btn.getAttribute("data-filter") === filtro));
      });
    };

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => applyFilter(btn.getAttribute("data-filter")));
    });
    if (galleryItems.length) applyFilter("all");

    // ---------- Lightbox ----------
    const lightbox = document.getElementById("lightbox");
    const botonesGaleria = Array.from(document.querySelectorAll("[data-gallery]"));
    botonesGaleria.forEach((btn) => {
      btn.setAttribute("aria-haspopup", "dialog");
      btn.setAttribute("aria-controls", "lightbox");
    });

    if (lightbox && typeof lightbox.showModal === "function") {
      const img = document.getElementById("lightboxImg");
      const titleEl = document.getElementById("lightboxTitle");
      const descEl = document.getElementById("lightboxDesc");
      const counterEl = document.getElementById("lightboxCounter");
      const cta = document.getElementById("lightboxCta");
      const closeBtn = lightbox.querySelector("[data-lightbox-close]");
      const prevBtn = lightbox.querySelector("[data-lightbox-prev]");
      const nextBtn = lightbox.querySelector("[data-lightbox-next]");
      let listaActual = [];
      let indiceActual = 0;

      const botonesVisibles = () => botonesGaleria.filter((btn) => btn.getClientRects().length > 0);

      const mostrar = (indice) => {
        if (!listaActual.length) return;
        indiceActual = (indice + listaActual.length) % listaActual.length;
        const btn = listaActual[indiceActual];
        const thumb = btn.querySelector("img");
        const titulo = btn.getAttribute("data-title") || (thumb ? thumb.alt : "");
        const descripcion = thumb ? thumb.alt : "";
        const origen = btn.getAttribute("data-webp") || (thumb ? thumb.currentSrc || thumb.src : "");

        img.src = origen;
        img.alt = descripcion;
        titleEl.textContent = titulo;
        descEl.textContent = descripcion;
        counterEl.textContent = `${indiceActual + 1} / ${listaActual.length}`;
        cta.href = waUrl(`¡Hola VEDIAMO! Me gustó la foto «${titulo}» del sitio y quiero cotizar algo inspirado en ese diseño.`);
        cta.setAttribute("aria-label", `Quiero algo así: cotizar por WhatsApp algo inspirado en «${titulo}»`);

        const soloUna = listaActual.length < 2;
        if (prevBtn) prevBtn.hidden = soloUna;
        if (nextBtn) nextBtn.hidden = soloUna;
      };

      const abrir = (btn) => {
        listaActual = botonesVisibles();
        indiceActual = Math.max(0, listaActual.indexOf(btn));
        mostrar(indiceActual);
        document.documentElement.classList.add("lightbox-open");
        lightbox.showModal();
        if (closeBtn) closeBtn.focus();
      };

      document.addEventListener("click", (event) => {
        const btn = event.target instanceof Element ? event.target.closest("[data-gallery]") : null;
        if (!btn) return;
        abrir(btn);
      });

      if (prevBtn) prevBtn.addEventListener("click", () => mostrar(indiceActual - 1));
      if (nextBtn) nextBtn.addEventListener("click", () => mostrar(indiceActual + 1));
      if (closeBtn) closeBtn.addEventListener("click", () => lightbox.close());

      lightbox.addEventListener("click", (event) => {
        if (event.target === lightbox) lightbox.close();
      });

      lightbox.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") { event.preventDefault(); mostrar(indiceActual - 1); }
        if (event.key === "ArrowRight") { event.preventDefault(); mostrar(indiceActual + 1); }
      });

      lightbox.addEventListener("close", () => {
        document.documentElement.classList.remove("lightbox-open");
        img.removeAttribute("src");
      });

      // Deslizar con el dedo en móvil
      let toqueX = null;
      lightbox.addEventListener("touchstart", (event) => {
        if (event.touches.length === 1) toqueX = event.touches[0].clientX;
      }, { passive: true });
      lightbox.addEventListener("touchend", (event) => {
        if (toqueX === null) return;
        const delta = event.changedTouches[0].clientX - toqueX;
        toqueX = null;
        if (Math.abs(delta) > 48) mostrar(indiceActual + (delta < 0 ? 1 : -1));
      }, { passive: true });
    }

    // ---------- Formulario corto -> WhatsApp ----------
    const form = document.getElementById("orderForm");
    if (form) {
      const categoria = form.querySelector("#categoria");
      const grupos = Array.from(form.querySelectorAll("[data-group]"));
      const fechaInput = form.querySelector("#fecha");
      const result = form.querySelector("#formResult");
      const resultLink = form.querySelector("#formResultLink");

      if (fechaInput) {
        const hoyISO = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;
        fechaInput.min = hoyISO;
      }

      const sincronizarGrupos = () => {
        const valor = categoria ? categoria.value : "";
        grupos.forEach((grupo) => {
          grupo.hidden = grupo.getAttribute("data-group") !== valor;
        });
      };
      if (categoria) {
        categoria.addEventListener("change", sincronizarGrupos);
        sincronizarGrupos();
      }

      const val = (name) => {
        const campo = form.elements.namedItem(name);
        return campo && typeof campo.value === "string" ? campo.value.trim() : "";
      };

      const formatoFecha = (iso) => {
        if (!iso) return "";
        const partes = iso.split("-").map(Number);
        if (partes.length !== 3 || partes.some(Number.isNaN)) return iso;
        const fecha = new Date(partes[0], partes[1] - 1, partes[2]);
        return fecha.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
      };

      const armarMensaje = (cat) => {
        const nombre = val("nombre");
        const telefono = val("telefono");
        const fecha = formatoFecha(val("fecha"));
        const mensaje = val("mensaje");
        let lineas;

        if (cat === "pastel") {
          lineas = ["¡Hola VEDIAMO! Quiero cotizar un pastel personalizado."];
          if (val("ocasion")) lineas.push(`Ocasión: ${val("ocasion")}`);
          if (fecha) lineas.push(`Fecha: ${fecha}`);
          if (val("porciones")) lineas.push(`Porciones aproximadas: ${val("porciones")}`);
          if (val("sabores")) lineas.push(`Bizcocho, relleno o idea de diseño: ${val("sabores")}`);
        } else if (cat === "panaderia") {
          lineas = ["¡Hola VEDIAMO! Quiero pedir de panadería."];
          if (val("producto_pan")) lineas.push(`Producto: ${val("producto_pan")}`);
          if (val("cantidad_pan")) lineas.push(`Cantidad o presentación: ${val("cantidad_pan")}`);
          if (fecha) lineas.push(`Fecha de entrega: ${fecha}`);
        } else if (cat === "temporada") {
          lineas = ["¡Hola VEDIAMO! Quiero apartar un producto de temporada."];
          if (val("producto_temporada")) lineas.push(`Producto y tamaño: ${val("producto_temporada")}`);
          if (val("cantidad_temporada")) lineas.push(`Cantidad: ${val("cantidad_temporada")}`);
          if (fecha) lineas.push(`Fecha de entrega: ${fecha}`);
        } else if (cat === "catering") {
          lineas = ["¡Hola VEDIAMO! Quiero cotizar catering para mi evento."];
          if (val("tipo_evento")) lineas.push(`Tipo de evento: ${val("tipo_evento")}`);
          if (fecha) lineas.push(`Fecha del evento: ${fecha}`);
          if (val("invitados")) lineas.push(`Invitados aproximados: ${val("invitados")}`);
          if (val("lugar")) lineas.push(`Zona o lugar: ${val("lugar")}`);
          if (val("servicio")) lineas.push(`Servicio de interés: ${val("servicio")}`);
        } else {
          lineas = ["¡Hola VEDIAMO! Quiero cotizar un pedido especial."];
          if (fecha) lineas.push(`Fecha: ${fecha}`);
        }

        if (mensaje) lineas.push(`Detalles: ${mensaje}`);
        lineas.push(`Soy: ${nombre}`, `Mi WhatsApp: ${telefono}`);
        return lineas.join("\n");
      };

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        if (!form.reportValidity()) return;

        const texto = armarMensaje(categoria ? categoria.value : "");
        const url = waUrl(texto);

        if (resultLink) resultLink.href = url;
        if (result) result.hidden = false;

        window.open(url, "_blank", "noopener");

        if (result) {
          result.focus({ preventScroll: true });
          if (typeof result.scrollIntoView === "function") {
            result.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
        }
      });
    }
  });
})();
