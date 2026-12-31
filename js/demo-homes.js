/* Illustrative homes for the public demo only. No addresses, offers or images
   here represent a live listing. Keep this separate from provider inventory. */
(function (root) {
  "use strict";
  // City, state, sample ZIP, approximate map pin, home style, sample price ($k).
  const markets = [
    ["Birmingham","AL","35203",33.52,-86.81,"porch",289],
    ["Anchorage","AK","99501",61.22,-149.9,"lodge",485],
    ["Tucson","AZ","85701",32.22,-110.97,"villa",558],
    ["Little Rock","AR","72201",34.75,-92.28,"ranch",265],
    ["Los Angeles","CA","90026",34.08,-118.26,"villa",1475],
    ["San Francisco","CA","94107",37.77,-122.4,"loft",925],
    ["San Diego","CA","92101",32.72,-117.16,"condo",735],
    ["Sacramento","CA","95814",38.58,-121.49,"porch",515],
    ["San Jose","CA","95112",37.34,-121.88,"house",1220],
    ["Boulder","CO","80302",40.02,-105.28,"lodge",950],
    ["Hartford","CT","06103",41.77,-72.68,"town",318],
    ["Wilmington","DE","19801",39.74,-75.55,"town",349],
    ["Washington","DC","20001",38.91,-77.02,"loft",685],
    ["Orlando","FL","32801",28.54,-81.38,"villa",575],
    ["Tampa","FL","33602",27.95,-82.46,"condo",410],
    ["Jacksonville","FL","32202",30.33,-81.66,"ranch",345],
    ["Atlanta","GA","30309",33.79,-84.39,"house",498],
    ["Savannah","GA","31401",32.08,-81.09,"porch",425],
    ["Honolulu","HI","96815",21.28,-157.83,"condo",795],
    ["Meridian","ID","83642",43.61,-116.39,"ranch",420],
    ["Springfield","IL","62701",39.8,-89.65,"porch",219],
    ["Indianapolis","IN","46204",39.77,-86.16,"town",259],
    ["Jeffersonville","IN","47130",38.28,-85.74,"house",289],
    ["New Albany","IN","47150",38.29,-85.82,"porch",229],
    ["Utica","IN","47130",38.34,-85.65,"ranch",248],
    ["Des Moines","IA","50309",41.59,-93.62,"house",310],
    ["Wichita","KS","67202",37.69,-97.34,"ranch",225],
    ["Louisville","KY","40205",38.23,-85.69,"porch",328],
    ["Louisville","KY","40202",38.25,-85.75,"loft",235],
    ["Bowling Green","KY","42101",36.99,-86.44,"ranch",279],
    ["New Orleans","LA","70115",29.92,-90.1,"porch",465],
    ["Portland","ME","04101",43.66,-70.26,"town",515],
    ["Baltimore","MD","21224",39.29,-76.56,"town",345],
    ["Boston","MA","02118",42.34,-71.07,"loft",915],
    ["Cambridge","MA","02139",42.36,-71.1,"condo",765],
    ["Detroit","MI","48201",42.35,-83.07,"town",195],
    ["Grand Rapids","MI","49503",42.96,-85.66,"house",358],
    ["Minneapolis","MN","55401",44.98,-93.27,"loft",395],
    ["Jackson","MS","39201",32.3,-90.18,"porch",195],
    ["Kansas City","MO","64108",39.08,-94.58,"house",375],
    ["St. Louis","MO","63101",38.63,-90.19,"loft",228],
    ["Bozeman","MT","59715",45.68,-111.04,"lodge",715],
    ["Omaha","NE","68102",41.26,-95.93,"house",335],
    ["Reno","NV","89501",39.53,-119.81,"ranch",486],
    ["Las Vegas","NV","89101",36.17,-115.14,"condo",299],
    ["Manchester","NH","03101",42.99,-71.46,"porch",418],
    ["Jersey City","NJ","07302",40.72,-74.04,"loft",745],
    ["Newark","NJ","07102",40.74,-74.17,"town",420],
    ["Albuquerque","NM","87102",35.09,-106.65,"villa",489],
    ["New York City","NY","10001",40.75,-74,"loft",995],
    ["Queens","NY","11101",40.75,-73.94,"condo",659],
    ["Buffalo","NY","14202",42.89,-78.88,"porch",258],
    ["Raleigh","NC","27601",35.78,-78.64,"town",385],
    ["Greensboro","NC","27401",36.07,-79.79,"ranch",239],
    ["Fargo","ND","58102",46.89,-96.79,"house",310],
    ["Columbus","OH","43215",39.96,-83,"loft",295],
    ["Cincinnati","OH","45202",39.1,-84.51,"town",315],
    ["Cleveland","OH","44113",41.49,-81.7,"porch",249],
    ["Oklahoma City","OK","73102",35.47,-97.52,"ranch",225],
    ["Bend","OR","97701",44.06,-121.31,"lodge",695],
    ["Philadelphia","PA","19103",39.95,-75.17,"town",425],
    ["Pittsburgh","PA","15222",40.44,-80,"loft",299],
    ["Providence","RI","02903",41.82,-71.41,"condo",365],
    ["Columbia","SC","29201",34,-81.03,"ranch",279],
    ["Sioux Falls","SD","57104",43.55,-96.73,"house",339],
    ["Memphis","TN","38103",35.15,-90.05,"porch",225],
    ["Knoxville","TN","37902",35.96,-83.92,"lodge",549],
    ["Dallas","TX","75201",32.79,-96.8,"loft",415],
    ["Houston","TX","77002",29.76,-95.37,"house",385],
    ["San Antonio","TX","78205",29.42,-98.49,"ranch",285],
    ["Fort Worth","TX","76102",32.75,-97.33,"town",339],
    ["Austin","TX","78701",30.27,-97.74,"condo",435],
    ["Salt Lake City","UT","84101",40.76,-111.9,"house",598],
    ["Burlington","VT","05401",44.48,-73.21,"lodge",645],
    ["Richmond","VA","23220",37.55,-77.46,"porch",405],
    ["Virginia Beach","VA","23451",36.85,-75.98,"condo",495],
    ["Spokane","WA","99201",47.66,-117.43,"house",405],
    ["Charleston","WV","25301",38.35,-81.63,"ranch",189],
    ["Milwaukee","WI","53202",43.04,-87.9,"loft",289],
    ["Madison","WI","53703",43.07,-89.38,"town",385],
    ["Jackson","WY","83001",43.48,-110.76,"lodge",1295],
  ];
  const styles = {
    porch: ["Garden Cottage","Single family",3,2,1560,"listing-10","family","dining","A covered porch leads into a bright living room and a separate dining room."],
    ranch: ["Courtyard Ranch","Single family",3,2,1710,"listing-20","family","office","A single-level layout with a home office tucked behind the kitchen."],
    house: ["Maple House","Single family",4,2.5,2350,"hero-bg","family","dining","A wide living space opens to a dining room and a kitchen with an island."],
    town: ["Park Townhome","Townhome",3,2.5,1830,"listing-17","modern","office","A home office sits above the main living level, with a half bath downstairs."],
    lodge: ["Timber Lodge","Single family",4,3,2860,"listing-09","family","dining","Warm timber floors connect a high-ceilinged living area and a spacious dining room."],
    condo: ["Skyline Condo","Condo / Loft",1,1,865,"listing-18","modern",null,"A compact one-bedroom home with a light-filled living room and an efficient kitchen."],
    loft: ["Gallery Loft","Condo / Loft",2,2,1280,"listing-13","modern",null,"A two-bedroom loft with tall windows and a kitchen facing the living area."],
    villa: ["Terrace Villa","Estate",5,4.5,4350,"mansion-2","mansion","theater","A contemporary villa with a home theater, open kitchen and a shaded terrace."],
  };
  const gallery = n => "images/gallery/g-" + String(n).padStart(2,"0") + ".jpg";
  function demos() {
    return markets.map(([city,state,postalCode,lat,lng,style,price]) => {
      const [name,propertyType,beds,baths,base,file,tag,extra,desc] = styles[style];
      const seed = Number(postalCode);
      // Keep featured theater results visually distinct using the stock villa set.
      const villaCover = {AZ:"mansion-2",CA:"mansion-3",FL:"mansion-4",NM:"mansion-6"};
      const cover = style==="villa" ? villaCover[state] || file : file;
      const image = "images/" + cover + ".jpg";
      const original = price * 1000;
      const images = [image, gallery([1,3,4,6,7,8,11,13,15,20,22][seed % 11]),
        gallery([16,18,21,23][seed % 4]), gallery(seed % 2 ? 19 : 24), gallery(9)];
      return {
        id: "demo-" + state.toLowerCase() + "-" + postalCode + "-" + style,
        provider: "demo", status: "demo", title: city + " " + name, location: city + ", " + state + " " + postalCode,
        city, state, postalCode, lat, lng, beds, baths, propertyType, style, image, images, desc,
        sqft: base + (seed % 15 - 6) * 10, tags: [tag], rentable: false,
        listPrice: original, offer: original - Math.round(price * .035) * 1000, blueBook: original - Math.round(price * .02) * 1000,
        extraRooms: extra ? [extra] : [],
      };
    });
  }

  // Only name additional spaces explicitly described by each demo.
  const features = {
    "sr-001": ["theater"], "sr-002": ["lounge"], "sr-003": ["cellar"],
    "sr-005": ["ballroom"], "sr-010": ["garage"], "sr-011": ["office"],
    "sr-017": ["garage"], "sr-019": ["parlor"], "sr-023": ["parlor"],
  };
  const labels = {theater:"Home theater", lounge:"Lower lounge", cellar:"Wine cellar",
    ballroom:"Ballroom", garage:"Garage", office:"Home office", parlor:"Parlor", dining:"Dining room"};
  const references = {
    living: [1,3,4,6,7,8,11,13,15,20,22], kitchen: [16,17,18,21,23], bedroom: [19,24], bathroom: [9], dining:[2,12],
  };
  const interiors = {living:["mansion-5","listing-11","listing-12","listing-13","listing-21"],kitchen:["listing-19"]};
  const photoTypes=new Map();
  for (const [type,ids] of Object.entries(references)) {
    for(const id of ids) photoTypes.set(gallery(id),type);
    for(const file of interiors[type] || []) photoTypes.set("images/"+file+".jpg",type);
  }
  function roomPhoto(home,type,used=[]) {
    return (home.images || []).find(src=>photoTypes.get(src)===type && !used.some(room=>room.photo===src)) || "";
  }
  function roomsFor(home) {
    const rooms = [];
    const add = (type, label, index = 0) => {
      const id = index ? type + "-" + index : type;
      const photo = type==="parlor"
        ? roomPhoto(home,"living",rooms)
        : index <= 1 ? roomPhoto(home, type) : "";
      rooms.push({id, type, label, index, photo});
    };
    add("living", home.id === "sr-019" ? "Front parlor" : "Living room");
    add("kitchen","Kitchen");
    for (const type of home.extraRooms || features[home.id] || []) {
      add(type, home.id === "sr-019" ? "Rear parlor" : home.id === "sr-011" ? "Office loft" : labels[type]);
    }
    if (roomPhoto(home,"dining") && !rooms.some(r=>r.type==="dining")) add("dining","Dining room");
    for (let i = 1; i <= home.beds; i++) {
      const primary = i === 1 || (home.id === "sr-002" && i === 2);
      add("bedroom", primary ? (home.id === "sr-002" ? "Primary suite " + i : "Primary bedroom") : "Bedroom " + i, i);
    }
    for (let i = 1; i <= Math.floor(home.baths); i++) add("bathroom", i === 1 ? "Main bathroom" : "Bathroom " + i, i);
    if (home.baths % 1 === .5) add("powder","Half bath");
    return rooms;
  }
  function catalog(base) {
    return [...base,...demos()].map(home => {
      const state = home.location.match(/, ([A-Z]{2})(?: |$)/)?.[1];
      const city = home.city || home.location.split(", ").at(-2);
      const rooms = roomsFor(home);
      // One reference per modeled room. Keep outdoor shots but omit
      // alternate interiors that depict a different home.
      const interiorsInUse = new Set(rooms.map(r=>r.photo).filter(Boolean));
      const images = home.images.filter(src=>src===home.image || interiorsInUse.has(src) ||
        !photoTypes.has(src));
      return {...home, state, city, rooms, images, amenities: [...new Set(rooms.map(r => r.label.replace(/ \d+$/, "")))].slice(0,6)};
    });
  }
  if (typeof module !== "undefined") module.exports = {catalog,roomsFor};
  if (root.SRU_PROPERTIES) root.SRU_PROPERTIES = catalog(root.SRU_PROPERTIES);
})(typeof window === "undefined" ? globalThis : window);
