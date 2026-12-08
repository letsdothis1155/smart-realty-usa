import test from "node:test";
import assert from "node:assert/strict";
import { chosenPinId, pinBounds, pinsFromListings } from "./earth-pins.mjs";

test("pins keep one marker per home and drop bad coordinates", () => {
  const pins = pinsFromListings([
    { id: "sr-001", lat: 38.25, lng: -85.76, title: "Highlands", label: "$240,000" },
    { id: "sr-001", lat: 38.25, lng: -85.76, title: "duplicate" },
    { id: "bad", lat: "nope", lng: -85.7, title: "Missing lat" },
    { id: "pole", lat: 91, lng: -85.7, title: "Off the map" },
    { id: "  ", lat: 38.2, lng: -85.7, title: "Blank id" },
    { id: "sr-002", lat: "38.19", lng: "-85.70", title: "  " },
  ]);
  assert.deepEqual(pins.map((pin) => pin.id), ["sr-001", "sr-002"]);
  assert.equal(pins[0].label, "$240,000");
  assert.equal(pins[1].title, "Home");
  assert.equal(pins[1].lat, 38.19);
});

test("selection stays on the chosen home and falls back to the first pin", () => {
  const pins = pinsFromListings([
    { id: "a", lat: 38.2, lng: -85.7, title: "A" },
    { id: "b", lat: 38.3, lng: -85.6, title: "B" },
  ]);
  assert.equal(chosenPinId(pins, "b"), "b");
  assert.equal(chosenPinId(pins, "missing"), "a");
  assert.equal(chosenPinId([], "a"), "");
});

test("several homes get a padded map box and one home stays a close fly-to", () => {
  const spread = pinBounds(pinsFromListings([
    { id: "a", lat: 38.2, lng: -85.8, title: "A" },
    { id: "b", lat: 38.4, lng: -85.6, title: "B" },
  ]));
  assert.equal(spread.single, false);
  assert.ok(spread.west < -85.8);
  assert.ok(spread.east > -85.6);
  assert.ok(spread.south < 38.2);
  assert.ok(spread.north > 38.4);

  const one = pinBounds(pinsFromListings([
    { id: "a", lat: 38.2, lng: -85.8, title: "A" },
  ]));
  assert.equal(one.single, true);
});
