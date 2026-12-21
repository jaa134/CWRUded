// Campus numbers link directly to the corresponding place on the university map.
interface Location {
  address: string;
  marker?: number;
  code?: string;
  hint?: string;
}

export const locations: Record<string, Location> = {
  ksl: {
    marker: 1046131,
    address: "11055 Euclid Avenue",
    code: "KSL",
    hint: "Look for the curved stone façade and tall columns facing KSL Oval.",
  },

  tink: {
    marker: 1046274,
    address: "11038 Bellflower Road",
    code: "TVUC",
    hint: "Look for a curved glass wall and a low, silver roof.",
  },

  veale: { marker: 1057181, address: "2138 Adelbert Road", code: "VEAL" },

  thwing: {
    marker: 1046130,
    address: "11111 Euclid Avenue",
    code: "THWG",
    hint: "Look for the glass entry between the two brick wings on Euclid Avenue.",
  },

  leutner: {
    marker: 1046205,
    address: "1619 Mistletoe Drive",
    hint: "Look for a low roof and a long glass wall on Mistletoe Drive.",
  },

  nord: { marker: 1046155, address: "2095 Martin Luther King Jr. Drive", code: "NORD" },

  pbl: {
    marker: 1046145,
    address: "11119 Bellflower Road",
    code: "PBLB",
    hint: "Look for the curved stainless steel panels above the red brick walls.",
  },

  cafe: { marker: 1046166, address: "10900 Euclid Avenue", code: "CRAW" },
  wyant: { marker: 1057180, address: "1610 East 118th Street", code: "WYNT" },

  fribley: {
    marker: 1046282,
    address: "2315 Murray Hill Road",
    code: "FRIB",
    hint: "The name is on the brick wall to the right of the glass entrance.",
  },

  think: {
    marker: 1046172,
    address: "11201 Cedar Avenue",
    code: "RYMX",
    hint: "Look for the glass stair tower on Richey-Mixon Hall.",
  },

  lagoon: { address: "Wade Lagoon, University Circle" },
  field: { marker: 1057187, address: "DiSanto Field, CWRU" },
  uptown: { address: "Euclid Avenue, Uptown" },

  onetoone: {
    marker: 1057182,
    address: "2130 Adelbert Road",
    hint: "The arrow in this photo marks a temporary entrance. Check the signs on arrival.",
  },

  wade: {
    marker: 1046492,
    address: "11451 Juniper Road",
    code: "WADE",
    hint: "Look for the low building at the bend in the path. Wade Commons is between Norton House and Denison Hall, just north of Raymond House.",
  },

  adelbert: { marker: 1046165, address: "2040 Adelbert Road", code: "ADEL" },

  gund: {
    marker: 1046146,
    address: "11075 East Boulevard",
    code: "GUND",
    hint: "Follow the brick-lined path to the law school.",
  },

  mandel: { marker: 1046144, address: "11235 Bellflower Road", code: "MSASS" },
  mather: { marker: 1046133, address: "11201 Euclid Avenue", code: "MTHH" },
  haydn: { marker: 1046134, address: "11118 Bellflower Road", code: "HYDN" },
  harkness: { marker: 1046139, address: "11200 Bellflower Road", code: "HARK" },
  amasa: { marker: 1046167, address: "10940 Euclid Avenue", code: "AMAS" },

  sears: { marker: 1046153, address: "2083 Martin Luther King Jr. Drive", code: "SEAR" },
  awsmith: { marker: 1046177, address: "2102 Adelbert Road", code: "SMTH" },
  strosacker: { marker: 1046154, address: "2125 Adelbert Road", code: "STRO" },
  eldred: { marker: 1046163, address: "2070 Adelbert Road", code: "ELDR" },

  alumni: { marker: 1046147, address: "11310 Juniper Road", code: "LINS" },
  den: { marker: 1046358, address: "11377 Bellflower Court" },
  tomlinson: { marker: 1046273, address: "2121 Martin Luther King Jr. Drive", code: "TOML" },

  bingham: {
    marker: 1046175,
    address: "2104 Adelbert Road",
    code: "BING",
    hint: "On the Case Quad next to A.W. Smith, near Olin. This archive photo shows the original brick façade.",
  },

  olin: {
    marker: 1046176,
    address: "2101 Martin Luther King Jr. Drive",
    code: "OLIN",
    hint: "Look for the wood canopy and OLIN lettering beside the glass doors.",
  },

  glennan: { marker: 1046173, address: "2123 Martin Luther King Jr. Drive", code: "GLEN" },
  rockefeller: { marker: 1046157, address: "2076 Adelbert Road", code: "ROCK" },

  millis: {
    marker: 1046160,
    address: "2074 Adelbert Road",
    code: "MILL",
    hint: "Look for the glass entrance to Hovorka Atrium on Adelbert Road. It serves Millis, Clapp and DeGrace.",
  },

  clark: { marker: 1046136, address: "11130 Bellflower Road", code: "CLRK" },
  kent: { marker: 1046178, address: "2100 Adelbert Road", code: "KHSM" },
  severance: { address: "11001 Euclid Avenue" },
  garden: { address: "11030 East Boulevard" },
  art: { address: "11150 East Boulevard" },
  allen: { marker: 1046190, address: "11000 Euclid Avenue", code: "ALLN" },

  samson: {
    address: "9501 Euclid Avenue",
    hint: "Follow the tree-lined walk to the glass entrance under the Samson Pavilion sign.",
  },

  maltz: { marker: 1046125, address: "1855 Ansel Road", code: "MPAC" },
  memorial: { marker: 1046140, address: "11220 Bellflower Road", code: "MTHM" },
  guilford: { marker: 1046137, address: "11112 Bellflower Road", code: "GUIL" },
  dively: { marker: 1046141, address: "11234 Bellflower Road", code: "DVLY" },
  wickenden: { marker: 1046156, address: "2071 Martin Luther King Jr. Drive", code: "WICK" },

  denison: {
    marker: 1046196,
    address: "1650 East 115th Street",
    code: "DEN",
    hint: "Look for the low building across the drive next to the campus sign.",
  },

  research: { marker: 1046188, address: "2103 Cornell Road", code: "WRB" },
  community: { marker: 1046143, address: "11402 Bellflower Road", code: "MANDC" },
  hillel: { address: "11303 Euclid Avenue" },
  bellflower: { marker: 1046150, address: "11427 Bellflower Road", code: "BFHL" },
  moca: { address: "11400 Euclid Avenue", hint: "Look for the dark reflective walls that angle out over the plaza." },

  clarke: { marker: 1046211, address: "1596 East 115th Street" },
  jones: { marker: 1046276, address: "1576 East 115th Street" },
  cutler: { marker: 1046207, address: "1616 East 115th Street" },
  cutter: { marker: 1046201, address: "11301 Juniper Road", code: "CUTR" },
  hitchcock: { marker: 1046208, address: "1626 East 115th Street" },
  norton: { marker: 1046214, address: "11443 Juniper Road" },
  pierce: { marker: 1046209, address: "1636 East 115th Street" },
  raymond: { marker: 1046215, address: "11447 Juniper Road" },
  sherman: { marker: 1046216, address: "11439 Juniper Road" },
  smith: { marker: 1046202, address: "11311 Juniper Road" },
  storrs: { marker: 1046210, address: "1615 Mistletoe Drive" },
  taft: { marker: 1046203, address: "11341 Juniper Road" },
  taplin: { marker: 1046204, address: "11331 Juniper Road" },
  tyler: { marker: 1046217, address: "11435 Juniper Road" },

  howe: { marker: 1046236, address: "2335 Murray Hill Road" },
  staley: { marker: 1046237, address: "2365 Murray Hill Road" },
  tippit: { marker: 1046238, address: "2355 Murray Hill Road" },
};

export function walkingDirections(id: string) {
  const destination = locations[id]!.address + ", Cleveland, OH 44106";
  return "https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=" + encodeURIComponent(destination);
}

export function campusMap(marker: number) {
  return "https://map.case.edu/?id=2244#!m/" + marker;
}
