/**
 * Airport reference data for the search fields.
 *
 * This is a bundled list of major international airports rather than a live
 * lookup: it resolves instantly as the user types, needs no extra request, and
 * does not depend on an upstream endpoint. Every entry is real — nothing here
 * is generated or filled in to pad the list.
 *
 * Coverage is the Philippines in full plus the routes Philippine travellers
 * actually fly: Asia, the Gulf, Oceania, North America and Europe. An airport
 * that is not listed can still be searched by typing its three-letter IATA
 * code directly, so the list being finite never blocks a search.
 *
 * If full global coverage is wanted later, `searchAirports` is the only thing
 * the UI calls — it can be swapped for a server-backed place lookup without
 * touching the field component.
 */

export type Airport = {
  /** Three-letter IATA code, the only thing ever sent to the search API. */
  iata: string;
  /** Airport name, e.g. "Ninoy Aquino International". */
  name: string;
  city: string;
  country: string;
};

export const AIRPORTS: Airport[] = [
  // --- Philippines ---------------------------------------------------------
  { iata: "MNL", name: "Ninoy Aquino International", city: "Manila", country: "Philippines" },
  { iata: "CEB", name: "Mactan–Cebu International", city: "Cebu", country: "Philippines" },
  { iata: "DVO", name: "Francisco Bangoy International", city: "Davao", country: "Philippines" },
  { iata: "CRK", name: "Clark International", city: "Angeles", country: "Philippines" },
  { iata: "ILO", name: "Iloilo International", city: "Iloilo", country: "Philippines" },
  { iata: "BCD", name: "Bacolod–Silay", city: "Bacolod", country: "Philippines" },
  { iata: "KLO", name: "Kalibo International", city: "Kalibo", country: "Philippines" },
  { iata: "MPH", name: "Godofredo P. Ramos (Caticlan)", city: "Boracay", country: "Philippines" },
  { iata: "PPS", name: "Puerto Princesa International", city: "Puerto Princesa", country: "Philippines" },
  { iata: "TAG", name: "Bohol–Panglao International", city: "Panglao", country: "Philippines" },
  { iata: "CGY", name: "Laguindingan", city: "Cagayan de Oro", country: "Philippines" },
  { iata: "ZAM", name: "Zamboanga International", city: "Zamboanga", country: "Philippines" },
  { iata: "GES", name: "General Santos International", city: "General Santos", country: "Philippines" },
  { iata: "TAC", name: "Daniel Z. Romualdez", city: "Tacloban", country: "Philippines" },
  { iata: "DGT", name: "Sibulan", city: "Dumaguete", country: "Philippines" },
  { iata: "LAO", name: "Laoag International", city: "Laoag", country: "Philippines" },
  { iata: "BXU", name: "Bancasi", city: "Butuan", country: "Philippines" },
  { iata: "RXS", name: "Roxas", city: "Roxas City", country: "Philippines" },
  { iata: "USU", name: "Francisco B. Reyes", city: "Coron", country: "Philippines" },
  { iata: "SFS", name: "Subic Bay International", city: "Subic Bay", country: "Philippines" },

  // --- East & Southeast Asia ----------------------------------------------
  { iata: "SIN", name: "Changi", city: "Singapore", country: "Singapore" },
  { iata: "HKG", name: "Hong Kong International", city: "Hong Kong", country: "Hong Kong" },
  { iata: "MFM", name: "Macau International", city: "Macau", country: "Macau" },
  { iata: "BKK", name: "Suvarnabhumi", city: "Bangkok", country: "Thailand" },
  { iata: "DMK", name: "Don Mueang International", city: "Bangkok", country: "Thailand" },
  { iata: "HKT", name: "Phuket International", city: "Phuket", country: "Thailand" },
  { iata: "CNX", name: "Chiang Mai International", city: "Chiang Mai", country: "Thailand" },
  { iata: "KUL", name: "Kuala Lumpur International", city: "Kuala Lumpur", country: "Malaysia" },
  { iata: "PEN", name: "Penang International", city: "Penang", country: "Malaysia" },
  { iata: "BKI", name: "Kota Kinabalu International", city: "Kota Kinabalu", country: "Malaysia" },
  { iata: "CGK", name: "Soekarno–Hatta International", city: "Jakarta", country: "Indonesia" },
  { iata: "DPS", name: "Ngurah Rai International", city: "Denpasar", country: "Indonesia" },
  { iata: "SUB", name: "Juanda International", city: "Surabaya", country: "Indonesia" },
  { iata: "SGN", name: "Tan Son Nhat International", city: "Ho Chi Minh City", country: "Vietnam" },
  { iata: "HAN", name: "Noi Bai International", city: "Hanoi", country: "Vietnam" },
  { iata: "DAD", name: "Da Nang International", city: "Da Nang", country: "Vietnam" },
  { iata: "PNH", name: "Phnom Penh International", city: "Phnom Penh", country: "Cambodia" },
  { iata: "REP", name: "Siem Reap–Angkor International", city: "Siem Reap", country: "Cambodia" },
  { iata: "VTE", name: "Wattay International", city: "Vientiane", country: "Laos" },
  { iata: "RGN", name: "Yangon International", city: "Yangon", country: "Myanmar" },
  { iata: "BWN", name: "Brunei International", city: "Bandar Seri Begawan", country: "Brunei" },
  { iata: "NRT", name: "Narita International", city: "Tokyo", country: "Japan" },
  { iata: "HND", name: "Haneda", city: "Tokyo", country: "Japan" },
  { iata: "KIX", name: "Kansai International", city: "Osaka", country: "Japan" },
  { iata: "NGO", name: "Chubu Centrair International", city: "Nagoya", country: "Japan" },
  { iata: "FUK", name: "Fukuoka", city: "Fukuoka", country: "Japan" },
  { iata: "CTS", name: "New Chitose", city: "Sapporo", country: "Japan" },
  { iata: "OKA", name: "Naha", city: "Okinawa", country: "Japan" },
  { iata: "ICN", name: "Incheon International", city: "Seoul", country: "South Korea" },
  { iata: "GMP", name: "Gimpo International", city: "Seoul", country: "South Korea" },
  { iata: "PUS", name: "Gimhae International", city: "Busan", country: "South Korea" },
  { iata: "CJU", name: "Jeju International", city: "Jeju", country: "South Korea" },
  { iata: "TPE", name: "Taoyuan International", city: "Taipei", country: "Taiwan" },
  { iata: "TSA", name: "Songshan", city: "Taipei", country: "Taiwan" },
  { iata: "KHH", name: "Kaohsiung International", city: "Kaohsiung", country: "Taiwan" },
  { iata: "PEK", name: "Beijing Capital International", city: "Beijing", country: "China" },
  { iata: "PKX", name: "Beijing Daxing International", city: "Beijing", country: "China" },
  { iata: "PVG", name: "Shanghai Pudong International", city: "Shanghai", country: "China" },
  { iata: "SHA", name: "Shanghai Hongqiao International", city: "Shanghai", country: "China" },
  { iata: "CAN", name: "Guangzhou Baiyun International", city: "Guangzhou", country: "China" },
  { iata: "SZX", name: "Shenzhen Bao'an International", city: "Shenzhen", country: "China" },
  { iata: "XMN", name: "Xiamen Gaoqi International", city: "Xiamen", country: "China" },
  { iata: "CTU", name: "Chengdu Shuangliu International", city: "Chengdu", country: "China" },

  // --- South Asia ----------------------------------------------------------
  { iata: "DEL", name: "Indira Gandhi International", city: "Delhi", country: "India" },
  { iata: "BOM", name: "Chhatrapati Shivaji Maharaj International", city: "Mumbai", country: "India" },
  { iata: "BLR", name: "Kempegowda International", city: "Bengaluru", country: "India" },
  { iata: "MAA", name: "Chennai International", city: "Chennai", country: "India" },
  { iata: "HYD", name: "Rajiv Gandhi International", city: "Hyderabad", country: "India" },
  { iata: "COK", name: "Cochin International", city: "Kochi", country: "India" },
  { iata: "CMB", name: "Bandaranaike International", city: "Colombo", country: "Sri Lanka" },
  { iata: "MLE", name: "Velana International", city: "Malé", country: "Maldives" },
  { iata: "KTM", name: "Tribhuvan International", city: "Kathmandu", country: "Nepal" },
  { iata: "DAC", name: "Hazrat Shahjalal International", city: "Dhaka", country: "Bangladesh" },
  { iata: "ISB", name: "Islamabad International", city: "Islamabad", country: "Pakistan" },
  { iata: "KHI", name: "Jinnah International", city: "Karachi", country: "Pakistan" },
  { iata: "LHE", name: "Allama Iqbal International", city: "Lahore", country: "Pakistan" },

  // --- Middle East ---------------------------------------------------------
  { iata: "DXB", name: "Dubai International", city: "Dubai", country: "United Arab Emirates" },
  { iata: "DWC", name: "Al Maktoum International", city: "Dubai", country: "United Arab Emirates" },
  { iata: "AUH", name: "Zayed International", city: "Abu Dhabi", country: "United Arab Emirates" },
  { iata: "SHJ", name: "Sharjah International", city: "Sharjah", country: "United Arab Emirates" },
  { iata: "DOH", name: "Hamad International", city: "Doha", country: "Qatar" },
  { iata: "KWI", name: "Kuwait International", city: "Kuwait City", country: "Kuwait" },
  { iata: "BAH", name: "Bahrain International", city: "Manama", country: "Bahrain" },
  { iata: "MCT", name: "Muscat International", city: "Muscat", country: "Oman" },
  { iata: "RUH", name: "King Khalid International", city: "Riyadh", country: "Saudi Arabia" },
  { iata: "JED", name: "King Abdulaziz International", city: "Jeddah", country: "Saudi Arabia" },
  { iata: "DMM", name: "King Fahd International", city: "Dammam", country: "Saudi Arabia" },
  { iata: "AMM", name: "Queen Alia International", city: "Amman", country: "Jordan" },
  { iata: "BEY", name: "Beirut–Rafic Hariri International", city: "Beirut", country: "Lebanon" },
  { iata: "TLV", name: "Ben Gurion", city: "Tel Aviv", country: "Israel" },
  { iata: "IST", name: "Istanbul", city: "Istanbul", country: "Turkey" },
  { iata: "SAW", name: "Sabiha Gökçen International", city: "Istanbul", country: "Turkey" },

  // --- Oceania -------------------------------------------------------------
  { iata: "SYD", name: "Kingsford Smith", city: "Sydney", country: "Australia" },
  { iata: "MEL", name: "Melbourne", city: "Melbourne", country: "Australia" },
  { iata: "BNE", name: "Brisbane", city: "Brisbane", country: "Australia" },
  { iata: "PER", name: "Perth", city: "Perth", country: "Australia" },
  { iata: "ADL", name: "Adelaide", city: "Adelaide", country: "Australia" },
  { iata: "DRW", name: "Darwin International", city: "Darwin", country: "Australia" },
  { iata: "AKL", name: "Auckland", city: "Auckland", country: "New Zealand" },
  { iata: "CHC", name: "Christchurch International", city: "Christchurch", country: "New Zealand" },
  { iata: "WLG", name: "Wellington International", city: "Wellington", country: "New Zealand" },
  { iata: "GUM", name: "Antonio B. Won Pat International", city: "Guam", country: "Guam" },
  { iata: "SPN", name: "Saipan International", city: "Saipan", country: "Northern Mariana Islands" },
  { iata: "NAN", name: "Nadi International", city: "Nadi", country: "Fiji" },
  { iata: "POM", name: "Jacksons International", city: "Port Moresby", country: "Papua New Guinea" },

  // --- North America -------------------------------------------------------
  { iata: "LAX", name: "Los Angeles International", city: "Los Angeles", country: "United States" },
  { iata: "SFO", name: "San Francisco International", city: "San Francisco", country: "United States" },
  { iata: "SAN", name: "San Diego International", city: "San Diego", country: "United States" },
  { iata: "SEA", name: "Seattle–Tacoma International", city: "Seattle", country: "United States" },
  { iata: "PDX", name: "Portland International", city: "Portland", country: "United States" },
  { iata: "LAS", name: "Harry Reid International", city: "Las Vegas", country: "United States" },
  { iata: "PHX", name: "Sky Harbor International", city: "Phoenix", country: "United States" },
  { iata: "DEN", name: "Denver International", city: "Denver", country: "United States" },
  { iata: "DFW", name: "Dallas/Fort Worth International", city: "Dallas", country: "United States" },
  { iata: "IAH", name: "George Bush Intercontinental", city: "Houston", country: "United States" },
  { iata: "ORD", name: "O'Hare International", city: "Chicago", country: "United States" },
  { iata: "ATL", name: "Hartsfield–Jackson International", city: "Atlanta", country: "United States" },
  { iata: "JFK", name: "John F. Kennedy International", city: "New York", country: "United States" },
  { iata: "EWR", name: "Newark Liberty International", city: "Newark", country: "United States" },
  { iata: "LGA", name: "LaGuardia", city: "New York", country: "United States" },
  { iata: "BOS", name: "Logan International", city: "Boston", country: "United States" },
  { iata: "IAD", name: "Dulles International", city: "Washington", country: "United States" },
  { iata: "DCA", name: "Ronald Reagan National", city: "Washington", country: "United States" },
  { iata: "MIA", name: "Miami International", city: "Miami", country: "United States" },
  { iata: "MCO", name: "Orlando International", city: "Orlando", country: "United States" },
  { iata: "HNL", name: "Daniel K. Inouye International", city: "Honolulu", country: "United States" },
  { iata: "ANC", name: "Ted Stevens International", city: "Anchorage", country: "United States" },
  { iata: "YVR", name: "Vancouver International", city: "Vancouver", country: "Canada" },
  { iata: "YYZ", name: "Toronto Pearson International", city: "Toronto", country: "Canada" },
  { iata: "YUL", name: "Montréal–Trudeau International", city: "Montréal", country: "Canada" },
  { iata: "YYC", name: "Calgary International", city: "Calgary", country: "Canada" },
  { iata: "MEX", name: "Benito Juárez International", city: "Mexico City", country: "Mexico" },

  // --- Europe --------------------------------------------------------------
  { iata: "LHR", name: "Heathrow", city: "London", country: "United Kingdom" },
  { iata: "LGW", name: "Gatwick", city: "London", country: "United Kingdom" },
  { iata: "STN", name: "Stansted", city: "London", country: "United Kingdom" },
  { iata: "MAN", name: "Manchester", city: "Manchester", country: "United Kingdom" },
  { iata: "EDI", name: "Edinburgh", city: "Edinburgh", country: "United Kingdom" },
  { iata: "DUB", name: "Dublin", city: "Dublin", country: "Ireland" },
  { iata: "CDG", name: "Charles de Gaulle", city: "Paris", country: "France" },
  { iata: "ORY", name: "Orly", city: "Paris", country: "France" },
  { iata: "AMS", name: "Schiphol", city: "Amsterdam", country: "Netherlands" },
  { iata: "BRU", name: "Brussels", city: "Brussels", country: "Belgium" },
  { iata: "FRA", name: "Frankfurt", city: "Frankfurt", country: "Germany" },
  { iata: "MUC", name: "Munich", city: "Munich", country: "Germany" },
  { iata: "BER", name: "Berlin Brandenburg", city: "Berlin", country: "Germany" },
  { iata: "ZRH", name: "Zurich", city: "Zurich", country: "Switzerland" },
  { iata: "GVA", name: "Geneva", city: "Geneva", country: "Switzerland" },
  { iata: "VIE", name: "Vienna International", city: "Vienna", country: "Austria" },
  { iata: "MAD", name: "Adolfo Suárez Madrid–Barajas", city: "Madrid", country: "Spain" },
  { iata: "BCN", name: "Barcelona–El Prat", city: "Barcelona", country: "Spain" },
  { iata: "LIS", name: "Humberto Delgado", city: "Lisbon", country: "Portugal" },
  { iata: "FCO", name: "Leonardo da Vinci–Fiumicino", city: "Rome", country: "Italy" },
  { iata: "MXP", name: "Malpensa", city: "Milan", country: "Italy" },
  { iata: "ATH", name: "Athens International", city: "Athens", country: "Greece" },
  { iata: "CPH", name: "Copenhagen", city: "Copenhagen", country: "Denmark" },
  { iata: "ARN", name: "Stockholm Arlanda", city: "Stockholm", country: "Sweden" },
  { iata: "OSL", name: "Oslo Gardermoen", city: "Oslo", country: "Norway" },
  { iata: "HEL", name: "Helsinki-Vantaa", city: "Helsinki", country: "Finland" },
  { iata: "PRG", name: "Václav Havel", city: "Prague", country: "Czechia" },
  { iata: "WAW", name: "Warsaw Chopin", city: "Warsaw", country: "Poland" },
  { iata: "BUD", name: "Budapest Ferenc Liszt International", city: "Budapest", country: "Hungary" },

  // --- Africa & South America ---------------------------------------------
  { iata: "CAI", name: "Cairo International", city: "Cairo", country: "Egypt" },
  { iata: "CMN", name: "Mohammed V International", city: "Casablanca", country: "Morocco" },
  { iata: "JNB", name: "O. R. Tambo International", city: "Johannesburg", country: "South Africa" },
  { iata: "CPT", name: "Cape Town International", city: "Cape Town", country: "South Africa" },
  { iata: "NBO", name: "Jomo Kenyatta International", city: "Nairobi", country: "Kenya" },
  { iata: "ADD", name: "Bole International", city: "Addis Ababa", country: "Ethiopia" },
  { iata: "LOS", name: "Murtala Muhammed International", city: "Lagos", country: "Nigeria" },
  { iata: "GRU", name: "Guarulhos International", city: "São Paulo", country: "Brazil" },
  { iata: "GIG", name: "Galeão International", city: "Rio de Janeiro", country: "Brazil" },
  { iata: "EZE", name: "Ministro Pistarini International", city: "Buenos Aires", country: "Argentina" },
  { iata: "SCL", name: "Arturo Merino Benítez International", city: "Santiago", country: "Chile" },
  { iata: "LIM", name: "Jorge Chávez International", city: "Lima", country: "Peru" },
  { iata: "BOG", name: "El Dorado International", city: "Bogotá", country: "Colombia" },
];

const BY_IATA = new Map(AIRPORTS.map((a) => [a.iata, a]));

export function airportByIata(code: string): Airport | undefined {
  return BY_IATA.get(code.trim().toUpperCase());
}

/** How a chosen airport reads in the field: "Manila (MNL)". */
export function formatAirport(a: Airport): string {
  return `${a.city} (${a.iata})`;
}

/** Strip accents so "Male" matches "Malé" and "Montreal" matches "Montréal". */
function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/**
 * Rank airports for a typed query. Exact code first, then codes and cities
 * that start with the query, then anything containing it.
 */
export function searchAirports(query: string, limit = 7): Airport[] {
  const q = fold(query.trim());
  if (!q) return [];

  const scored: { a: Airport; score: number }[] = [];
  for (const a of AIRPORTS) {
    const iata = fold(a.iata);
    const city = fold(a.city);
    const name = fold(a.name);
    const country = fold(a.country);

    let score = -1;
    if (iata === q) score = 0;
    else if (city === q) score = 1;
    else if (iata.startsWith(q)) score = 2;
    else if (city.startsWith(q)) score = 3;
    else if (name.startsWith(q)) score = 4;
    else if (city.includes(q)) score = 5;
    else if (name.includes(q)) score = 6;
    else if (country.startsWith(q)) score = 7;

    if (score >= 0) scored.push({ a, score });
  }

  scored.sort((x, y) => x.score - y.score || x.a.city.localeCompare(y.a.city));
  return scored.slice(0, limit).map((s) => s.a);
}
