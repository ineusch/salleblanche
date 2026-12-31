/* Icônes de ligne 24×24 (trait currentColor). */
(function () {
  var P = {
    gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>',
    srv1: '<rect x="3" y="8" width="18" height="8" rx="2"/><circle cx="7" cy="12" r=".8" fill="currentColor"/><path d="M11 12h6"/>',
    srv2: '<rect x="3" y="7" width="18" height="10" rx="1.5"/><circle cx="9.5" cy="12" r="3"/><circle cx="9.5" cy="12" r=".7" fill="currentColor"/><path d="M15.5 10h2.5M15.5 14h2.5M6 17v2M10 17v2M14 17v2"/>',
    srv3: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><rect x="10" y="10" width="4" height="4" rx=".6"/><path d="M9.5 3v4M12 3v4M14.5 3v4M9.5 17v4M12 17v4M14.5 17v4M3 9.5h4M3 12h4M3 14.5h4M17 9.5h4M17 12h4M17 14.5h4"/>',
    srv4: '<rect x="6" y="2.5" width="12" height="19" rx="2"/><path d="M9 7h6M9 12h6M9 17h6"/><circle cx="16" cy="7" r=".1" fill="currentColor"/>',
    srv5: '<ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    pw1: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0z M12 17v4"/>',
    pw2: '<path d="M3 19l3-11h12l3 11z M4.5 13.5h15 M9.5 8l-1 11 M14.5 8l1 11"/><path d="M12 2v2.5M5.5 4.5 7 6M18.5 4.5 17 6"/>',
    pw3: '<path d="M12 2 7 22M12 2l5 20M8.6 13h6.8M9.8 8h4.4M5 8h14M7 22h10"/>',
    pw4: '<path d="M12 3c.2 4-5 5.5-5 11a5 5 0 0 0 10 0c0-2.4-1.3-3.6-2.5-4.8C13.5 7.8 12.6 6 12 3z"/><path d="M12 21a2.2 2.2 0 0 1-2.2-2.2c0-1.7 2.2-2.8 2.2-4.8 0 2 2.2 3 2.2 4.8A2.2 2.2 0 0 1 12 21z"/>',
    pw5: '<path d="M8 21c1-5 1-12-1-18h10c-2 6-2 13-1 18z M5 21h14 M7.8 8h8.4 M8.6 14h6.8"/>',
    pw6: '<path d="M12 10v11M9 21h6"/><circle cx="12" cy="8.5" r="1.5"/><path d="M12 7V2M13.3 9.3l4.4 2.6M10.7 9.3l-4.4 2.6"/>',
    pw7: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="9.5" ry="5"/><path d="M12 2.5v3M12 18.5v3"/>',
    pw8: '<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
    cl8: '<path d="M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z"/><path d="M4 7l5 13h6l5-13"/><path d="M12 12.5v4M10.2 13.5l3.6 2M13.8 13.5l-3.6 2"/>',
    cl7: '<rect x="4" y="9" width="16" height="9" rx="1.5"/><path d="M8 9v9M12 9v9M16 9v9M8 5.5V3M12 5.5V3M16 5.5V3"/>',
    cl6: '<path d="M3 8h18M7 8v9a2.5 2.5 0 0 0 5 0V8M12 8v9a2.5 2.5 0 0 0 5 0V8"/>',
    cl1: '<circle cx="12" cy="12" r="1.8"/><path d="M12 10.2C12 4 17.5 4.2 17.5 7c0 2.2-2.8 3.2-5.5 3.2z"/><path d="M12 10.2C12 4 17.5 4.2 17.5 7c0 2.2-2.8 3.2-5.5 3.2z" transform="rotate(120 12 12)"/><path d="M12 10.2C12 4 17.5 4.2 17.5 7c0 2.2-2.8 3.2-5.5 3.2z" transform="rotate(240 12 12)"/>',
    cl2: '<rect x="3" y="5" width="18" height="8" rx="2"/><path d="M6 10h12M7 17v3M12 17v3M17 17v3"/>',
    cl3: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
    cl4: '<path d="M12 3s-7 8-7 12a7 7 0 0 0 14 0c0-4-7-12-7-12z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    cl5: '<path d="M5 4v14a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V4"/><path d="M5 11c2.3-2 4.7 2 7 0s4.7 2 7 0"/><circle cx="9" cy="16" r=".9"/><circle cx="14" cy="17.5" r=".9"/><circle cx="15" cy="14.5" r=".6"/>',
    web: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    sto: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
    ia: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M9.5 3v4M14.5 3v4M9.5 17v4M14.5 17v4M3 9.5h4M3 14.5h4M17 9.5h4M17 14.5h4"/>',
    sci: '<path d="M9 3h6M10 3v6l-5.5 10a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9"/>',
    home: '<path d="M4 18a8 8 0 1 1 16 0M12 18l4-6"/><circle cx="12" cy="18" r="1.2"/>',
    path: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
    salle: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    fast: '<path d="M4 5l8 7-8 7zM12 5l8 7-8 7z" fill="currentColor"/>',
    infra: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    rech: '<path d="M9 3h6M10 3v6l-5.5 10a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9"/>',
    missions: '<path d="M8 5H6v16h12V5h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9.5 14 2 2 3.5-4"/>',
    team: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.6-6 6-6s6 2.4 6 6"/><path d="M15.5 5.2a3 3 0 0 1 0 5.6M17.5 14.4c2.2.8 3.5 2.9 3.5 5.6"/>',
    campus: '<path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6M4 21h16"/>',
    job: '<path d="m4 4 7 16 2.3-6.7L20 11z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9a3 3 0 0 0-5 1.5c0 3 5 1.5 5 4.5a3 3 0 0 1-5 1.5M12 6.5v1.5M12 16v1.5"/>',
    warn: '<path d="M12 3 2.5 20h19z M12 10v5 M12 17.5v.1"/>',
    doc: '<path d="M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6M9 16h6"/>',
    auto: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    therm: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
    heat: '<path d="M10 14.5V5a2 2 0 0 1 4 0v9.5a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
    grid: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/><path d="M3 3l18 18"/>',
    cyber: '<path d="M12 3 4 6v6c0 4.5 3.2 7.8 8 9 4.8-1.2 8-4.5 8-9V6z"/><path d="M12 8v5M12 16v.1"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/>',
    star: '<path d="m12 3 2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'
  };
  window.Icons = {
    svg: function (name, size) {
      var s = size || 22;
      return '<svg class="ic" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.srv1) + '</svg>';
    }
  };
})();
