/* Smart Realty listing search: NL parse, government-entity filter, ranking, pagination. */
(function (root) {
  var PAGE_SIZE = 12;
  var GOV_RE =
    /\b(courthouse|county courthouse|clerk of court|county clerk(?:'s)? office|recorder(?:'s)? office|assessor(?:'s)? office|tax (?:office|collector)|sheriff(?:'s)? (?:office|department|dept)|county administration|city hall|municipal (?:building|office)|records department|hall of justice|judicial center|master commissioner(?:'s)? office)\b/i;
  var CITIES = {
    louisville: { state: "KY", lat: 38.2527, lng: -85.7585, aliases: ["lville", "louiville", "louisvil"] },
    jeffersonville: { state: "IN", lat: 38.2776, lng: -85.7372, aliases: ["jeffersonville in", "jeffersonville indiana"] },
    "new albany": { state: "IN", lat: 38.2856, lng: -85.8241, aliases: ["new albany in", "new albany indiana"] },
    utica: { state: "IN", lat: 38.3356, lng: -85.6547, aliases: ["utica in", "utica indiana"] },
    clarksville: { state: "IN", lat: 38.2967, lng: -85.7599, aliases: ["clarksville in"] },
    lexington: { state: "KY", lat: 38.0406, lng: -84.5037, aliases: ["lex"] },
    greensboro: { state: "NC", lat: 36.0726, lng: -79.792, aliases: ["greensbor", "gso"] },
    charlotte: { state: "NC", lat: 35.2271, lng: -80.8431, aliases: [] },
    nashville: { state: "TN", lat: 36.1627, lng: -86.7816, aliases: [] },
    "las vegas": { state: "NV", lat: 36.1699, lng: -115.1398, aliases: ["vegas"] },
    austin: { state: "TX", lat: 30.2672, lng: -97.7431, aliases: [] },
    miami: { state: "FL", lat: 25.7617, lng: -80.1918, aliases: [] },
    chicago: { state: "IL", lat: 41.8781, lng: -87.6298, aliases: [] },
    denver: { state: "CO", lat: 39.7392, lng: -104.9903, aliases: [] },
  };

  const states = {
    AL:"Alabama", AK:"Alaska", AZ:"Arizona", AR:"Arkansas", CA:"California", CO:"Colorado", CT:"Connecticut",
    DE:"Delaware", DC:"District of Columbia", FL:"Florida", GA:"Georgia", HI:"Hawaii", ID:"Idaho", IL:"Illinois",
    IN:"Indiana", IA:"Iowa", KS:"Kansas", KY:"Kentucky", LA:"Louisiana", ME:"Maine", MD:"Maryland", MA:"Massachusetts",
    MI:"Michigan", MN:"Minnesota", MS:"Mississippi", MO:"Missouri", MT:"Montana", NE:"Nebraska", NV:"Nevada",
    NH:"New Hampshire", NJ:"New Jersey", NM:"New Mexico", NY:"New York", NC:"North Carolina", ND:"North Dakota",
    OH:"Ohio", OK:"Oklahoma", OR:"Oregon", PA:"Pennsylvania", RI:"Rhode Island", SC:"South Carolina", SD:"South Dakota",
    TN:"Tennessee", TX:"Texas", UT:"Utah", VT:"Vermont", VA:"Virginia", WA:"Washington", WV:"West Virginia",
    WI:"Wisconsin", WY:"Wyoming",
  };
  const stateCodes = Object.keys(states).sort((a,b) => states[b].length - states[a].length);
  const cityAliases = {nyc:"new york city", "new york ny":"new york city ny", "washington d c":"washington dc",
    "las vegas nevada":"las vegas nv", "san fran":"san francisco", "st louis":"st louis mo"};
  const places = new Set((root.SRU_PROPERTIES || []).map(p => normalizePlace(p.city || "")));
  // Restrict a room search to spaces that can actually be toured.
  const roomNames = [...new Set((root.SRU_PROPERTIES || []).flatMap(p =>
    (p.rooms || []).map(room => room.label.replace(/ \d+$/, ""))
  ))].sort();
  const roomTerms = [...roomNames.map(name => name.toLowerCase()), "office", "theater", "cellar", "lounge", "parlor"]
    .sort((a,b) => b.length - a.length);
  function matchingRoom(home, name) {
    if (!name) return;
    return home.rooms?.find(r => r.type === name || r.label.replace(/ \d+$/, "").toLowerCase() === name);
  }

  function normalizePlace(value) {
    return String(value).toLowerCase().replace(/[.,]/g, " ").replace(/\s+/g, " ").trim();
  }

  function lev(a, b) {
    a = String(a || "");
    b = String(b || "");
    if (a === b) return 0;
    var m = a.length;
    var n = b.length;
    if (!m) return n;
    if (!n) return m;
    var prev = [];
    var cur = [];
    var i;
    var j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) {
        cur[j] = Math.min(cur[j - 1] + 1, prev[j] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur.slice();
    }
    return prev[n];
  }

  function moneyToken(raw, unit) {
    var n = Number(String(raw).replace(/,/g, ""));
    if (!Number.isFinite(n)) return 0;
    var u = String(unit || "").toLowerCase();
    if (u === "k") n *= 1000;
    if (u === "m") n *= 1000000;
    return Math.round(n);
  }

  function isGovernmentEntity(p) {
    var text = [p && p.title, p && p.address, p && p.location, p && p.propertyType].join(" ");
    return GOV_RE.test(text);
  }

  function hasHouseNumber(addr) {
    return /^\d+/.test(String(addr || "").trim());
  }

  function hasUsableRoomPhoto(p) {
    if (!p || isGovernmentEntity(p) || p.source === "court") return false;
    var imgs = Array.isArray(p.images) ? p.images.slice() : [];
    if (p.image) imgs.unshift(p.image);
    return imgs.some(function (img) {
      if (!img || String(img).indexOf("data:image/svg") === 0) return false;
      if (/NoImage|placeholder|courthouse|circuit.?court|photo-unavailable/i.test(img)) return false;
      if (/maps\.googleapis\.com\/maps\/api\/streetview/i.test(img)) return false;
      if (p.imageSource === "street_view") return false;
      if (p.primaryImageSource === "street_view" && !p.hasListingPhotos) return false;
      return true;
    });
  }

  function isListableHome(p) {
    if (!p) return false;
    if (isGovernmentEntity(p)) return false;
    var blob = [p.title, p.address, p.location].join(" ");
    if (/2611\s+harmony/i.test(blob)) return false;
    var addr = p.title || p.address || "";
    var src = String(p.source || "");
    if (src === "court" || src === "hud") return hasHouseNumber(addr);
    if (!hasHouseNumber(addr) && /\b(street|st|road|rd|avenue|ave|drive|dr|lane|ln|parkway|pkwy|blvd)\b/i.test(addr.replace(/^St\. /i,"Saint ")) && addr.split(/\s+/).length <= 6) {
      return false;
    }
    return !!(p.title || p.address);
  }

  function parseQuery(raw) {
    var q = String(raw || "").trim();
    var out = {
      raw: q,
      text: q,
      priceMin: 0,
      priceMax: 0,
      beds: 0,
      baths: 0,
      zip: "",
      city: "",
      state: "",
      nearMe: false,
      propertyType: "",
      rentable: false,
    };
    if (!q) return out;
    var s = q.toLowerCase();
    if (/\b(near me|nearby|around me|close to me)\b/.test(s)) out.nearMe = true;
    if (/\b(rent|rental|for rent|apartment)\b/.test(s)) out.rentable = true;
    var bed = s.match(/(\d+)\s*(?:bed|beds|bedroom|bedrooms|br)\b/);
    if (bed) out.beds = Number(bed[1]);
    var bath = s.match(/(\d+(?:\.\d+)?)\s*(?:bath|baths|bathroom|bathrooms|ba)\b/);
    if (bath) out.baths = Number(bath[1]);
    var under = s.match(/(?:\bunder|\bbelow|\bless than|<)\s*\$?\s*([\d.,]+)\s*(k|m)?\b/);
    if (under) out.priceMax = moneyToken(under[1], under[2]);
    var over = s.match(/(?:\bover|\babove|\bat least|>)\s*\$?\s*([\d.,]+)\s*(k|m)?\b/);
    if (over) out.priceMin = moneyToken(over[1], over[2]);
    if (/\bcondos?\b/.test(s)) out.propertyType = "condo";
    else if (/\btown(homes?|houses?)\b/.test(s)) out.propertyType = "town";
    else if (/\b(single family|houses?)\b/.test(s)) out.propertyType = "house";
    let place = normalizePlace(s
      .replace(/\d+(?:\.\d+)?\s*(?:bedrooms?|beds?|br|bathrooms?|baths?|ba)\b/g, " ")
      .replace(/(?:\b(?:under|below|less than|over|above|at least)|[<>])\s*\$?[\d.,]+\s*[km]?\b/g, " ")
      .replace(/\b(\d{5})(?:-\d{4})?\b/, (_,zip) => { out.zip = zip; return " "; }));
    if (roomNames.length) {
      // Parse after numeric filters so "3 bedroom" remains a bed count.
      const words = " " + place + " ";
      const term = roomTerms.find(name => words.includes(" " + name + " "));
      if (term) {
        out.room = term === "home office" ? "office" : term;
        place = words.replace(" " + term + " ", " ").replace(/\bwith(?: an?)?\b/g, " ");
      }
    }
    place = normalizePlace(place
      .replace(/\b(?:near me|nearby|around me|close to me|for sale|homes?|houses?|properties|property|single family|condos?|townhomes?|townhouses?|for rent|rentals?|apartments?)\b/g, " "));
    place = place.replace(/^(in|near|around) /,"");
    if (["usa","us","u s","u s a","united states","nationwide","all"].includes(place)) place = "";
    if (Object.hasOwn(cityAliases,place)) place = cityAliases[place];
    // Read only complete names or trailing codes. "in Portland" must not select Indiana.
    const code = stateCodes.find(key => [key.toLowerCase(), states[key].toLowerCase()].some(
      name => place === name || place.endsWith(" " + name)
    ));
    if (code) {
      out.state = code;
      const name = states[code].toLowerCase();
      place = place.slice(0, -(place.endsWith(name) ? name.length : 2)).trim();
    }
    const known = Object.keys(CITIES).find(name => name === place || CITIES[name].aliases.includes(place));
    if (known || (place && places.has(place))) {
      out.city = known || place;
      if (!out.state && known) out.state = CITIES[known].state;
      place = "";
    }
    out.text = place;
    return out;
  }

  function haversine(aLat, aLng, bLat, bLng) {
    if (![aLat, aLng, bLat, bLng].every(function (n) { return Number.isFinite(n) && n !== 0; })) return Infinity;
    var R = 3958.8;
    var dLat = ((bLat - aLat) * Math.PI) / 180;
    var dLng = ((bLng - aLng) * Math.PI) / 180;
    var x =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }

  function listingHay(p) {
    return [p.title, p.location, p.city, p.state, p.postalCode, p.desc, (p.tags || []).join(" "), p.propertyType, p.status, p.caseNumber]
      .join(" ")
      .toLowerCase();
  }

  function fuzzyHay(hay, token) {
    if (!token || token.length < 3) return hay.indexOf(token) !== -1;
    if (hay.indexOf(token) !== -1) return true;
    var parts = hay.split(/[^a-z0-9]+/);
    for (var i = 0; i < parts.length; i++) {
      if (Math.abs(parts[i].length - token.length) <= 2 && lev(parts[i], token) <= 1) return true;
    }
    return false;
  }

  function completeness(p) {
    var n = 0;
    if (p.listPrice || p.offer) n += 2;
    if (p.beds) n += 1;
    if (p.baths) n += 1;
    if (p.sqft) n += 1;
    if (p.lat && p.lng) n += 1;
    if (hasUsableRoomPhoto(p)) n += 2;
    if (p.desc && p.desc.length > 40) n += 1;
    if (p.propertyType) n += 1;
    return n;
  }

  function cityCoords(name) {
    var key = String(name || "").toLowerCase();
    return CITIES[key] || null;
  }

  function rankListings(list, parsed, origin) {
    var orig = origin || {};
    return list
      .map(function (p) {
        var hay = listingHay(p);
        var score = 0;
        var active = p.source === "hud" || (!p.source && (p.listPrice || 0) > 0);
        if (isGovernmentEntity(p)) score -= 1000;
        else if (active) score += 80;
        else if (p.source === "court") score += 20;
        else score += 40;
        if (parsed.zip && hay.indexOf(parsed.zip) !== -1) score += 40;
        if (parsed.city && fuzzyHay(hay, parsed.city)) score += 35;
        if (parsed.state && hay.indexOf(parsed.state.toLowerCase()) !== -1) score += 20;
        if (parsed.text) {
          parsed.text.split(" ").forEach(function (tok) {
            if (tok.length > 2 && fuzzyHay(hay, tok)) score += 8;
          });
        }
        var dist = haversine(orig.lat, orig.lng, Number(p.lat), Number(p.lng));
        if (Number.isFinite(dist) && dist < 250) score += Math.max(0, 30 - dist / 8);
        var listed = Date.parse(p.listingDate || p.listDate || "") || 0;
        if (listed) score += Math.max(0, 15 - (Date.now() - listed) / 86400000);
        score += completeness(p);
        if (hasUsableRoomPhoto(p)) score += 8;
        return { p: p, score: score, dist: dist };
      })
      .sort(function (a, b) { return b.score - a.score; })
      .map(function (row) {
        row.p._searchDist = row.dist;
        row.p._searchScore = row.score;
        return row.p;
      });
  }

  function filterListings(list, parsed, extra) {
    extra = extra || {};
    return (list || []).filter(function (p) {
      if (!isListableHome(p)) return false;
      if (parsed.room && !matchingRoom(p, parsed.room)) return false;
      if (extra.tag && extra.tag !== "all" && extra.tag !== "rentable" && extra.tag !== "deals" && !(p.tags || []).includes(extra.tag)) return false;
      if ((extra.rentable || parsed.rentable) && !p.rentable) return false;
      var price = Number(p.offer || p.listPrice || 0);
      var pmin = extra.priceMin || parsed.priceMin;
      var pmax = extra.priceMax || parsed.priceMax;
      if (pmin && price && price < pmin) return false;
      if (pmax && price && price > pmax) return false;
      if ((extra.beds || parsed.beds) && (p.beds || 0) < (extra.beds || parsed.beds)) return false;
      if ((extra.baths || parsed.baths) && (p.baths || 0) < (extra.baths || parsed.baths)) return false;
      var wantedType = extra.propertyType || parsed.propertyType;
      if (wantedType && !propertyTypeMatches(p, wantedType)) return false;
      const location = String(p.location || "");
      const zip = String(p.postalCode || location.match(/\b\d{5}\b/)?.[0] || "");
      const state = String(p.state || location.match(/\b([A-Z]{2})(?:\s+\d{5})?$/i)?.[1] || "").toUpperCase();
      if (parsed.zip && parsed.zip !== zip) return false;
      if (parsed.state && parsed.state !== state) return false;
      if (parsed.city) {
        const city = normalizePlace(p.city || location.split(",").at(-2) || location);
        if (city !== parsed.city && !(parsed.city === "las vegas" && city === "las vegas strip view")) return false;
      }
      if (parsed.text) {
        const hay = normalizePlace(listingHay(p));
        if (!parsed.text.split(" ").every(t => t.length <= 3 || /\d/.test(t)
          ? hay.split(" ").includes(t) : fuzzyHay(hay,t))) return false;
      }
      return true;
    });
  }

  function propertyTypeMatches(p, wanted) {
    var want = String(wanted || "").toLowerCase().trim();
    if (!want) return true;
    var blob = [p.propertyType, p.title, (p.tags || []).join(" ")].join(" ").toLowerCase();
    if (want === "condo") return /condo|loft|penthouse/.test(blob);
    if (want === "town") return /townhome|townhouse|town home|duplex|brownstone/.test(blob);
    if (want === "estate") return /estate|mansion|palace|villa/.test(blob);
    if (want === "house" || want === "single") {
      if (/condo|loft|penthouse|townhome|townhouse|duplex|brownstone/.test(blob)) return false;
      return /house|home|family|cottage|ranch|bungalow|residence|craftsman/.test(blob) || !blob.trim();
    }
    return blob.indexOf(want) !== -1;
  }

  function roomSimulatorHref(p, extra) {
    extra = extra || {};
    if (!p || !hasUsableRoomPhoto(p)) return "";
    var photo = extra.photo || (Array.isArray(p.images) && p.images[0]) || p.image || "";
    var href = "/tour/?listing=" + encodeURIComponent(p.id);
    if (photo) href += "&photo=" + encodeURIComponent(photo);
    if (extra.from) href += "&from=" + encodeURIComponent(extra.from);
    return href;
  }

  function paginate(list, page, size) {
    var s = size || PAGE_SIZE;
    var p = Math.max(1, page || 1);
    var start = (p - 1) * s;
    return { items: list.slice(start, start + s), page: p, pageSize: s, total: list.length, hasMore: start + s < list.length };
  }

  var api = {
    states,
    roomNames,
    matchingRoom,
    PAGE_SIZE: PAGE_SIZE,
    parseQuery: parseQuery,
    isGovernmentEntity: isGovernmentEntity,
    isListableHome: isListableHome,
    hasUsableRoomPhoto: hasUsableRoomPhoto,
    hasHouseNumber: hasHouseNumber,
    rankListings: rankListings,
    filterListings: filterListings,
    propertyTypeMatches: propertyTypeMatches,
    roomSimulatorHref: roomSimulatorHref,
    paginate: paginate,
    cityCoords: cityCoords,
    haversine: haversine,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SRUSearch = api;
})(typeof window !== "undefined" ? window : globalThis);
