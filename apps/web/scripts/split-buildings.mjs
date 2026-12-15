// Pure: the imported buildings as two files. Those with a subqueue are coloured by the schedule and
// load first; the rest (grey, about two thirds) follow. An import that gives a building a
// subqueue moves it to the first file by itself.
export function splitBuildings(collection) {
  const listed = [];
  const unlisted = [];
  for (const feature of collection.features) {
    (feature.properties?.q?.length ? listed : unlisted).push(feature);
  }
  return {
    listed: { type: "FeatureCollection", features: listed },
    unlisted: { type: "FeatureCollection", features: unlisted },
  };
}
