"use strict";

const { RESO_STATUS_MAP, LISTING_STATUS } = require("./constants");
const { normalizeListing, numberOr } = require("./normalize");

function roomMeasurements(rows) {
  if (!Array.isArray(rows)) return [];
  const result = [];
  const names = new Map(Object.entries({
    livingroom:"living", kitchen:"kitchen", diningroom:"dining", laundry:"utility",
    laundryroom:"utility", primarybedroom:"primary-bedroom", masterbedroom:"primary-bedroom",
    primarybathroom:"primary-bathroom", hallbathroom:"hall-bathroom", office:"office",
    familyroom:"family-room", den:"den"
  }));
  for (const row of rows) {
    const key = String(row?.RoomType || "").toLowerCase().replace(/[ -]/g, "");
    const id = names.get(key) || (/^(bedroom|bathroom)\d+$/.test(key) && key.replace(/(\d+)$/, "-$1"));
    const unit = String(row?.RoomLengthWidthUnits || "").trim().toLowerCase();
    const factor = ["feet","ft"].includes(unit) ? 1 : ["meters","metres","m"].includes(unit) ? 1/.3048 : 0;
    if (!id || !factor) continue;
    const widthFt = Number(row.RoomWidth)*factor, lengthFt = Number(row.RoomLength)*factor;
    if ([widthFt,lengthFt].every(n => n>=2 && n<=100)) result.push({id,label:row.RoomType,widthFt,lengthFt});
  }
  return result.filter(room => result.filter(other => room.id === other.id).length === 1);
}

/**
 * Maps one RESO Data Dictionary "Property" resource record to SmartRealty's
 * listing shape. Field names (ListPrice, BedroomsTotal, ...) follow the RESO
 * Data Dictionary, which MLS Grid, Bridge Interactive, and Spark API all
 * expose consistently over their RESO Web API (OData) endpoints.
 *
 * IDX display rules require carrying broker/agent attribution and an
 * "as of" timestamp with every listing shown publicly — that's mapped
 * through explicitly rather than dropped.
 */
function mapResoProperty(record = {}, mediaByKey = {}) {
  const address = record.UnparsedAddress
    ? record.UnparsedAddress
    : [record.StreetNumber, record.StreetName, record.City, record.StateOrProvince, record.PostalCode]
        .filter(Boolean)
        .join(" ");

  const media = mediaByKey[record.ListingKey] || [];
  const images = media.map((m) => m.MediaURL).filter(Boolean);

  return normalizeListing({
    id: record.ListingKey,
    mlsNumber: record.ListingId || record.ListingKey,
    providerListingId: record.ListingKey,
    title: address || "Untitled listing",
    address,
    city: record.City || "",
    state: record.StateOrProvince || "",
    postalCode: record.PostalCode || "",
    county: record.CountyOrParish || record.County || "",
    neighborhood: record.SubdivisionName || record.MLSAreaMajor || "",
    location: [record.City, record.StateOrProvince].filter(Boolean).join(", "),
    yearBuilt: record.YearBuilt,
    virtualTour: record.VirtualTourURLUnbranded || record.VirtualTourURLBranded || "",
    listingKind: "active_listing",
    latitude: record.Latitude,
    longitude: record.Longitude,
    image: images[0] || "",
    images,
    beds: numberOr(record.BedroomsTotal, 0),
    baths: numberOr(record.BathroomsTotalInteger ?? record.BathroomsTotalDecimal, 0),
    sqft: numberOr(record.LivingArea, 0),
    roomSizes: record.roomSizes ?? roomMeasurements(record.Rooms ?? record.PropertyRooms),
    lotSize: record.LotSizeSquareFeet,
    listPrice: numberOr(record.ListPrice, 0),
    status: RESO_STATUS_MAP[record.StandardStatus] || LISTING_STATUS.OFF_MARKET,
    propertyType: record.PropertyType || "",
    listingDate: record.ListingContractDate || record.OnMarketDate || record.ModificationTimestamp,
    priceHistory: record.PreviousListPrice
      ? [{ price: numberOr(record.PreviousListPrice), at: record.ModificationTimestamp }]
      : [],
    desc: record.PublicRemarks || "",
    listingOffice: record.ListOfficeName || "",
    listingAgent: record.ListAgentFullName || "",
    mlsSourceName: record.OriginatingSystemName || "",
    asOf: record.ModificationTimestamp || null,
    sourceUrl: record.ListingURL || "",
    lastUpdated: record.ModificationTimestamp || null,
    source: "reso",
  });
}

module.exports = { mapResoProperty };
