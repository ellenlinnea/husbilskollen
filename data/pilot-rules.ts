// Tillfällig pilotdata för 13 kontrollerade svenska kommuner medan vi bygger appen.
// I steg 4 flyttas dessa regler till molndatabasen (Supabase) så att de kan uppdateras live.
// Nyckeln i objektet är kommunens 4-siffriga SCB-kod.

import type { MunicipalityRule } from '../types/municipality';

export const PILOT_RULES: Record<string, MunicipalityRule> = {
  // Gotland (0980)
  '0980': {
    status: 'strict_ban',
    summary: {
      sv: 'Region Gotland förbjuder camping på offentlig plats, bland annat i Visby och vid de flesta badplatser.',
      en: 'Region Gotland prohibits camping in public areas, including Visby and most beaches.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – på vanlig P-plats (ryms i rutan)', en: 'Yes – regular bays (fits inside bay)' },
      },
      overnightInVehicle: {
        level: 'conditional',
        label: { sv: 'Beror på plats – endast om inga förbudsskyltar finns', en: 'Depends – only where no ban signs apply' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på offentlig plats (§ 15)', en: 'No – banned in public areas (§ 15)' },
      },
    },
    ordinanceQuote: {
      sv: 'Region Gotlands lokala ordningsföreskrifter (§ 15): Camping i tält, husvagn, husbil eller bil får inte ske på offentlig plats, bl.a. i Visby och vid de flesta badplatser.',
      en: 'Region Gotland local ordinances (§ 15): Camping in tents, caravans, motorhomes, or cars is prohibited in public areas, including Visby and most beaches.',
    },
    parkingOvernight: {
      sv: 'Att parkera lagligt på en vanlig P-plats och sova i husbilen är normalt tillåtet om bilen ryms i rutan och inga skyltar förbjuder det. Du får däremot inte fälla ut markis, ställa ut stolar och bord eller ta fram grill – då räknas det som camping.',
      en: 'Parking legally in a regular space and sleeping inside the motorhome is normally allowed if the vehicle fits within the bay and no signs forbid it. However, you may not roll out an awning, set out chairs and tables, or use a grill—that counts as camping.',
    },
    campingPublicSpace: {
      sv: 'Förbjudet på offentlig plats som gator, torg, parker och de flesta badplatser. Markiser, utemöbler, nivåklossar och grill räknas som camping. Använd campingplatser eller anvisade ställplatser.',
      en: 'Prohibited in public areas such as streets, squares, parks, and most beaches. Awnings, outdoor furniture, leveling blocks, and grills count as camping. Use campsites or designated motorhome pitches.',
    },
    zones: [
      {
        id: 'gotland-visby',
        name: { sv: 'Visby och offentliga platser', en: 'Visby & public areas' },
        description: {
          sv: 'Campingförbud på gator, torg, parker och de flesta badplatser. Kommunala ställplatser finns bl.a. vid Norra vågbrytaren (kan stängas under Almedalsveckan), Östra Byrummet och Östra Polhemslunden.',
          en: 'Camping banned on streets, squares, parks, and most beaches. Municipal pitches are available at Norra vågbrytaren (may close during Almedalen Week), Östra Byrummet, and Östra Polhemslunden.',
        },
        status: 'strict_ban',
        lat: 57.6348,
        lng: 18.2948,
      },
      {
        id: 'gotland-strander',
        name: { sv: 'Stränder och naturreservat', en: 'Beaches & nature reserves' },
        description: {
          sv: 'Terrängkörningslagen förbjuder körning och parkering på stränder och naturmark. Många kust- och badplatser har dessutom lokala campingförbud skyltade på plats.',
          en: 'Off-road driving laws forbid driving or parking on beaches and natural ground. Many coastal areas and beaches also have posted local camping bans.',
        },
        status: 'strict_ban',
        lat: 57.9319,
        lng: 19.1462,
      },
    ],
    sourceUrl: 'https://www.gotland.se',
    sourceLabel: { sv: 'Region Gotland – Lokala ordningsföreskrifter', en: 'Region Gotland – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Sotenäs (1427)
  '1427': {
    status: 'strict_ban',
    summary: {
      sv: 'Mycket strikta lokala regler som förbjuder både camping och övernattning i husbil på offentlig plats, badplatser och friluftsområden.',
      en: 'Very strict local rules banning both camping and overnight stays in motorhomes in public spaces, beaches, and recreation areas.',
    },
    verdicts: {
      dayParking: {
        level: 'conditional',
        label: { sv: 'Ja – men ofta kort tidsgräns och avgift', en: 'Yes – often short time limits & fees' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej – övernattning förbjuden på offentlig plats (§ 15)', en: 'No – overnight stays banned in public areas (§ 15)' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet utanför ställplats/camping', en: 'No – banned outside pitches/campsites' },
      },
    },
    ordinanceQuote: {
      sv: 'Sotenäs lokala ordningsföreskrifter (§ 15): Förbjudet att övernatta i husbil, husvagn, bil eller tält på offentlig plats, badplatser, friluftsområden och idrottsanläggningar.',
      en: 'Sotenäs local ordinances (§ 15): Sleeping overnight in motorhomes, caravans, cars, or tents is prohibited in public areas, beaches, recreation areas, and sports grounds.',
    },
    parkingOvernight: {
      sv: 'Kortare dagparkering följer skyltade trafikregler (ofta begränsad tid och avgift för husbil). Övernattning i fordonet på offentlig plats är förbjuden – använd officiell ställplats eller camping.',
      en: 'Short daytime parking follows posted signs (often time-limited and paid for motorhomes). Sleeping overnight in public spaces is prohibited—use an official pitch or campsite.',
    },
    campingPublicSpace: {
      sv: 'Helt förbjudet på offentlig plats samt badplatser, friluftsområden och idrottsanläggningar utan särskilt tillstånd eller anvisad ställplats.',
      en: 'Strictly prohibited in public spaces as well as beaches, outdoor recreation areas, and sports facilities unless officially designated.',
    },
    zones: [
      {
        id: 'sotenas-kustsamhallen',
        name: { sv: 'Smögen, Kungshamn, Hunnebostrand, Bovallstrand & Malmön', en: 'Smögen, Kungshamn, Hunnebostrand, Bovallstrand & Malmön' },
        description: {
          sv: 'Kommunens kartbilagor till ordningsföreskrifterna pekar ut tätorterna och kustsamhällena med strikt förbud mot camping och övernattning. Hård bevakning under sommaren.',
          en: 'Municipal ordinance maps mark these coastal towns with strict bans on camping and overnight stays. Heavily enforced during summer.',
        },
        status: 'strict_ban',
        lat: 58.3563,
        lng: 11.2194,
      },
    ],
    sourceUrl: 'https://www.sotenas.se',
    sourceLabel: { sv: 'Sotenäs kommun – Allmänna lokala ordningsföreskrifter', en: 'Sotenäs Municipality – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Malmö (1280)
  '1280': {
    status: 'strict_ban',
    summary: {
      sv: 'Malmö förbjuder uttryckligen både camping och övernattning i husbil på all offentlig plats i kommunen.',
      en: 'Malmö explicitly bans both camping and sleeping overnight in motorhomes across all public areas.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats (under 3,5 ton)', en: 'Yes – standard bays (under 3.5 t)' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej – övernattning i husbil förbjuden (§ 16)', en: 'No – overnight stays in motorhomes banned (§ 16)' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – endast tillåtet på campingplats', en: 'No – only permitted at campsites' },
      },
    },
    ordinanceQuote: {
      sv: 'Malmös lokala ordningsföreskrifter (§ 16): "Camping får inte ske på offentlig plats... Med camping avses här tillfälligt boende och övernattning i tält, husvagn, husbil, annat fordon eller annan anordning."',
      en: 'Malmö local ordinances (§ 16): "Camping is prohibited in public areas... Camping includes temporary lodging and overnight stays in tents, caravans, motorhomes, or other vehicles."',
    },
    parkingOvernight: {
      sv: 'Vanlig parkering dagtid följer P-skyltar och 24-timmarsregeln (tunga fordon över 3,5 ton hänvisas till särskilda ytor som Hyllie Väster). Att sova över i husbilen på gator, parker eller P-platser är förbjudet.',
      en: 'Daytime parking follows road signs and the 24-hour rule (vehicles over 3.5 t are directed to areas like Hyllie Väster). Sleeping overnight in motorhomes on streets, parks, or public lots is prohibited.',
    },
    campingPublicSpace: {
      sv: 'Endast tillåtet på iordningställda campingplatser (t.ex. Sibbarps Camping). All fri övernattning och camping på offentlig plats är förbjuden.',
      en: 'Only permitted at designated campsites (such as Sibbarps Camping). All wild overnight stays and camping in public areas are prohibited.',
    },
    zones: [
      {
        id: 'malmo-offentlig',
        name: { sv: 'Gator, parker och stränder i hela tätorten', en: 'Streets, parks & beaches across the city' },
        description: {
          sv: 'Camping och övernattning i fordon är förbjudet på all offentlig plats i Malmö. Hänvisning sker till etablerade campingplatser.',
          en: 'Camping and sleeping in vehicles is prohibited across all public areas in Malmö. Visitors are referred to established campsites.',
        },
        status: 'strict_ban',
        lat: 55.605,
        lng: 13.0038,
      },
    ],
    sourceUrl: 'https://malmo.se',
    sourceLabel: { sv: 'Malmö stad – Lokala ordningsföreskrifter', en: 'City of Malmö – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Åre (2321)
  '2321': {
    status: 'strict_ban',
    summary: {
      sv: 'Åre förbjuder camping på offentlig plats (gator, vägar och parker) och har särskilt förbud på Tossön i Järpen.',
      en: 'Åre bans camping in public areas (streets, roads, and parks) and has a specific ban on Tossön in Järpen.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats enligt skyltar', en: 'Yes – regular parking per road signs' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej på gator/parker – använd ställplats eller camping', en: 'No on streets/parks – use pitches or campsites' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – endast på särskilt anvisade platser', en: 'No – only in designated areas' },
      },
    },
    ordinanceQuote: {
      sv: 'Åres lokala ordningsföreskrifter: Camping är endast tillåtet på särskilt anvisade platser och är uttryckligen förbjudet på Tossön i Järpen.',
      en: 'Åre local ordinances: Camping is only allowed in designated areas and is explicitly prohibited on Tossön in Järpen.',
    },
    parkingOvernight: {
      sv: 'Vanlig parkering enligt trafikregler och skyltar är tillåten. För centrala Åre hänvisas husbilar till anvisade parkeringar (t.ex. Kyrklägdan sommartid), ställplatser eller campingar.',
      en: 'Regular parking follows traffic signs. In central Åre, motorhomes are directed to designated parking areas (such as Kyrklägdan in summer), pitches, or campsites.',
    },
    campingPublicSpace: {
      sv: 'Camping är endast tillåtet på särskilt anvisade platser. Uppställning med markis, stolar eller boende på allmänna gator och parker är förbjudet.',
      en: 'Camping is only permitted in specially designated areas. Setting up awnings, chairs, or staying on public streets and parks is prohibited.',
    },
    zones: [
      {
        id: 'are-tosson',
        name: { sv: 'Tossön i Järpen', en: 'Tossön in Järpen' },
        description: {
          sv: 'Uttryckligt campingförbud inskrivet i kommunens lokala ordningsföreskrifter.',
          en: 'Explicit camping ban written into the municipal local ordinances.',
        },
        status: 'strict_ban',
        lat: 63.3478,
        lng: 13.4573,
      },
      {
        id: 'are-centrum',
        name: { sv: 'Åre tätort och offentliga platser', en: 'Central Åre & public spaces' },
        description: {
          sv: 'Camping med husbil och husvagn är förbjudet på allmänna vägar, gator och parker. Använd ställplatser eller campingar.',
          en: 'Camping with motorhomes and caravans is prohibited on public roads, streets, and parks. Use pitches or campsites.',
        },
        status: 'strict_ban',
        lat: 63.399,
        lng: 13.0815,
      },
    ],
    sourceUrl: 'https://are.se',
    sourceLabel: { sv: 'Åre kommun – Lokala ordningsföreskrifter', en: 'Åre Municipality – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Östersund (2380)
  '2380': {
    status: 'strict_ban',
    summary: {
      sv: 'Östersund förbjuder camping med husbil och husvagn på offentlig plats såsom allmänna vägar, gator, torg och parker.',
      en: 'Östersund bans camping with motorhomes and caravans in public areas including roads, streets, squares, and parks.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats enligt skyltar', en: 'Yes – regular parking per road signs' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej på offentlig plats – använd camping/ställplats', en: 'No in public spaces – use campsites/pitches' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på gator, torg och parker', en: 'No – banned on streets, squares & parks' },
      },
    },
    ordinanceQuote: {
      sv: 'Östersunds lokala ordningsföreskrifter: Camping med husbil och husvagn får inte ske på offentlig plats (allmänna vägar, gator, torg och parker).',
      en: 'Östersund local ordinances: Camping with motorhomes and caravans is prohibited in public areas (public roads, streets, squares, and parks).',
    },
    parkingOvernight: {
      sv: 'Vanlig parkering följer gällande skyltar och trafikregler. För övernattning hänvisar kommunen till campingar och anvisade husbilsplatser (t.ex. Storsjöstrand under sommaren).',
      en: 'Regular parking follows road signs. For overnight stays, the municipality refers visitors to campsites and designated motorhome spots (such as Storsjöstrand in summer).',
    },
    campingPublicSpace: {
      sv: 'Förbjudet på offentlig plats i kommunen enligt lokala ordningsföreskrifter.',
      en: 'Prohibited in public areas across the municipality under local ordinances.',
    },
    zones: [
      {
        id: 'ostersund-centrum',
        name: { sv: 'Offentliga platser i Östersund', en: 'Public spaces in Östersund' },
        description: {
          sv: 'Campingförbud på gator, torg och parker. Använd t.ex. Östersunds camping eller sommaröppna ställplatser vid Storsjöstrand.',
          en: 'Camping ban on streets, squares, and parks. Use Östersunds Camping or summer pitches at Storsjöstrand.',
        },
        status: 'strict_ban',
        lat: 63.1792,
        lng: 14.6357,
      },
    ],
    sourceUrl: 'https://www.ostersund.se',
    sourceLabel: { sv: 'Östersunds kommun – Lokala ordningsföreskrifter', en: 'Östersund Municipality – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Stockholm (0180)
  '0180': {
    status: 'strict_ban',
    summary: {
      sv: 'Camping är förbjudet på offentlig plats (§ 17) och tunga husbilar över 4,25 ton har nattförbud på gator kl. 22–06.',
      en: 'Camping is banned in public spaces (§ 17) and motorhomes over 4.25 tonnes are barred from street parking at night (22:00–06:00).',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats mot avgift (ryms i rutan)', en: 'Yes – paid bays if vehicle fits' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej över 4,25 t (22–06) – ställplats rekommenderas', en: 'No over 4.25 t (22–06) – use official pitches' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på all offentlig plats (§ 17)', en: 'No – banned in all public areas (§ 17)' },
      },
    },
    ordinanceQuote: {
      sv: 'Stockholms allmänna lokala ordningsföreskrifter (§ 17): Camping får inte ske på offentlig plats. Lokala trafikföreskrifter förbjuder dessutom fordon över 4,25 ton på väg kl. 22.00–06.00.',
      en: 'Stockholm local ordinances (§ 17): Camping is prohibited in public areas. Local traffic rules also ban parking on roads from 22:00 to 06:00 for vehicles over 4.25 tonnes.',
    },
    parkingOvernight: {
      sv: 'Husbil under 4,25 ton får parkera dagtid i vanlig P-ruta mot avgift. Tunga husbilar över 4,25 ton får inte stå på väg/gata kl. 22.00–06.00. För övernattning hänvisas till ställplatser som Långholmen.',
      en: 'Motorhomes under 4.25 t may park in regular paid bays. Vehicles over 4.25 t may not park on streets between 22:00 and 06:00. For overnight stays, use pitches such as Långholmen.',
    },
    campingPublicSpace: {
      sv: 'Förbjudet på all offentlig plats (gator, torg, parker och badplatser) enligt stadens allmänna lokala ordningsföreskrifter.',
      en: 'Prohibited in all public areas (streets, squares, parks, and beaches) under Stockholm local ordinances.',
    },
    zones: [
      {
        id: 'stockholm-tunga-fordon',
        name: { sv: 'Nattförbud för tunga fordon (> 4,25 ton)', en: 'Night ban for heavy vehicles (> 4.25 t)' },
        description: {
          sv: 'Lokala trafikföreskrifter förbjuder parkering på väg inom kommunen kl. 22.00–06.00 för fordon med totalvikt över 4,25 ton.',
          en: 'Local traffic regulations prohibit parking on roads within the municipality from 22:00 to 06:00 for vehicles over 4.25 tonnes.',
        },
        status: 'strict_ban',
        lat: 59.3293,
        lng: 18.0686,
      },
    ],
    sourceUrl: 'https://start.stockholm',
    sourceLabel: { sv: 'Stockholms stad – Parkering och ordningsföreskrifter', en: 'City of Stockholm – Parking & local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Göteborg (1480)
  '1480': {
    status: 'strict_ban',
    summary: {
      sv: 'Camping är förbjudet på offentlig plats, badplatser och rekreationsområden. Särskilda husbilsparkeringar finns via Parkering Göteborg.',
      en: 'Camping is banned in public places, beaches, and recreation areas. Dedicated motorhome lots are provided via Parkering Göteborg.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats eller husbilsparkering', en: 'Yes – regular bays or motorhome lots' },
      },
      overnightInVehicle: {
        level: 'conditional',
        label: { sv: 'Begränsat – använd anvisad husbilsparkering/camping', en: 'Restricted – use designated lots or campsites' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på gator, badplatser & parker', en: 'No – banned on streets, beaches & parks' },
      },
    },
    ordinanceQuote: {
      sv: 'Göteborgs lokala ordningsföreskrifter: Camping på offentlig plats, badplatser och i stadens rekreationsområden är förbjudet utan tillstånd.',
      en: 'Gothenburg local ordinances: Camping in public areas, beaches, and municipal recreation areas is prohibited without permission.',
    },
    parkingOvernight: {
      sv: 'Vanlig parkering i P-ruta gäller dagtid. På vissa anpassade besöksparkeringar (t.ex. Valhalla IP) kan husbil stå mot avgift med krav på 4 meters säkerhetsavstånd. För övernattning och camping hänvisas till ställplatser och campingar.',
      en: 'Standard bay parking applies during the day. Selected visitor lots (e.g. Valhalla IP) offer paid motorhome spaces with a 4 m safety distance requirement. For camping/overnight stays, use pitches or campsites.',
    },
    campingPublicSpace: {
      sv: 'Förbjudet på gator, torg, badplatser och i rekreationsområden utan tillstånd.',
      en: 'Prohibited on streets, squares, beaches, and recreation areas without permission.',
    },
    zones: [
      {
        id: 'goteborg-bad-rekreation',
        name: { sv: 'Badplatser, parker och rekreationsområden', en: 'Beaches, parks & recreation areas' },
        description: {
          sv: 'Fricamping med husbil är inte tillåten. Staden hänvisar till organiserade ställplatser eller campingar (t.ex. i Skatås).',
          en: 'Wild camping with motorhomes is not allowed. Visitors are directed to organized pitches or campsites (e.g. Skatås).',
        },
        status: 'strict_ban',
        lat: 57.7089,
        lng: 11.9746,
      },
    ],
    sourceUrl: 'https://goteborg.se',
    sourceLabel: { sv: 'Göteborgs stad – Lokala ordningsföreskrifter', en: 'City of Gothenburg – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Borgholm (0885)
  '0885': {
    status: 'strict_ban',
    summary: {
      sv: 'Borgholm räknar även övernattning i husbil som camping i sina lokala ordningsföreskrifter och förbjuder det på offentlig plats.',
      en: 'Borgholm classifies sleeping in a motorhome as camping in its local ordinances and bans it in public areas.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats enligt skyltar', en: 'Yes – regular parking per signs' },
      },
      overnightInVehicle: {
        level: 'forbidden',
        label: { sv: 'Nej på offentlig plats – räknas som camping', en: 'No in public spaces – counts as camping' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – använd öns campingar eller hamnställplatser', en: 'No – use campsites or harbor pitches' },
      },
    },
    ordinanceQuote: {
      sv: 'Borgholms lokala ordningsföreskrifter definierar camping som "övernattning i tält, husvagn, husbil, bil eller liknande", vilket inte är tillåtet på offentlig plats.',
      en: 'Borgholm local ordinances define camping as "overnight stays in tents, caravans, motorhomes, cars, or similar", prohibited in public areas.',
    },
    parkingOvernight: {
      sv: 'Dagparkering sker enligt P-skyltar. Övernattning i husbil på badplatsparkeringar eller offentlig plats räknas som förbjuden camping. Använd öns campingar och hamnställplatser (t.ex. Byxelkrok, Böda, Stora Rör och Kårehamn).',
      en: 'Daytime parking follows posted signs. Sleeping overnight at beach lots or public spaces counts as prohibited camping. Use official campsites or harbor pitches (e.g. Byxelkrok, Böda, Stora Rör, Kårehamn).',
    },
    campingPublicSpace: {
      sv: 'Förbjudet på offentlig plats. Högt tryck och aktiv tillsyn på hela norra Öland under sommarsäsongen.',
      en: 'Prohibited in public spaces. High tourist pressure and active enforcement across northern Öland during summer.',
    },
    zones: [
      {
        id: 'borgholm-kusten',
        name: { sv: 'Badplatser, hamnar och kustområden på norra Öland', en: 'Beaches, harbors & northern Öland coast' },
        description: {
          sv: 'Starkt begränsat för fri övernattning och camping. Flera hamnar har arrenderade ställplatser avsedda för husbilar.',
          en: 'Strongly restricted for wild overnight stays and camping. Several harbors operate designated motorhome pitches.',
        },
        status: 'strict_ban',
        lat: 56.8797,
        lng: 16.6563,
      },
    ],
    sourceUrl: 'https://www.borgholm.se',
    sourceLabel: { sv: 'Borgholms kommun – Lokala ordningsföreskrifter', en: 'Borgholm Municipality – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Varberg (1383)
  '1383': {
    status: 'restricted_zones',
    summary: {
      sv: 'Camping och övernattning i husbil är begränsat eller förbjudet på utpekade offentliga platser, särskilt vid bad- och kustområden.',
      en: 'Camping and sleeping overnight in a motorhome are restricted or banned in designated public places, especially coastal and beach areas.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats enligt skyltar', en: 'Yes – regular parking per signs' },
      },
      overnightInVehicle: {
        level: 'conditional',
        label: { sv: 'Beror på plats – nattförbud vid kusten/badplatser', en: 'Depends – night bans at beaches & coast' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej i utpekade bad- och rekreationsområden', en: 'No in designated beach & recreation areas' },
      },
    },
    ordinanceQuote: {
      sv: 'Varbergs lokala ordningsföreskrifter: Camping och övernattning i fordon är förbjudet på utpekade centrala bad- och rekreationsområden utanför anvisade platser.',
      en: 'Varberg local ordinances: Camping and overnight stays in vehicles are prohibited in designated central beach and recreation areas outside official sites.',
    },
    parkingOvernight: {
      sv: 'Vanlig parkering gäller enligt skyltar. Vid populära kust- och badplatsparkeringar (t.ex. Getterön) råder skyltade nattförbud för husbilar under sommaren – använd stadens ställplatser eller campingar.',
      en: 'Regular parking follows signs. Popular coastal and beach lots (such as Getterön) have posted night bans for motorhomes in summer—use official pitches or campsites.',
    },
    campingPublicSpace: {
      sv: 'Förbjudet i utpekade bad- och rekreationsområden enligt lokala ordningsföreskrifter.',
      en: 'Prohibited in designated beach and recreation zones under local ordinances.',
    },
    zones: [
      {
        id: 'varberg-getteron-kust',
        name: { sv: 'Getterön och centrala bad- och rekreationsområden', en: 'Getterön & central beach/recreation areas' },
        description: {
          sv: 'Utpekade områden med förbud mot camping och övernattning i fordon utanför anvisade campingar och ställplatser.',
          en: 'Designated areas prohibiting camping and overnight vehicle stays outside official campsites and pitches.',
        },
        status: 'strict_ban',
        lat: 57.1225,
        lng: 12.2219,
      },
    ],
    sourceUrl: 'https://varberg.se',
    sourceLabel: { sv: 'Varbergs kommun – Lokala ordningsföreskrifter', en: 'Varberg Municipality – Local ordinances' },
    lastVerified: '2026-12-29',
  },

  // Båstad (1278)
  '1278': {
    status: 'restricted_zones',
    summary: {
      sv: 'Båstads lokala ordningsföreskrifter (18 §) förbjuder camping på offentlig plats och badplatser. I kustens naturreservat gäller dessutom nattförbud kl. 00–06.',
      en: 'Båstad local ordinances (§ 18) ban camping in public areas and beaches. Coastal nature reserves also enforce overnight bans (00:00–06:00).',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – vanlig P-plats (ryms i rutan)', en: 'Yes – standard parking bays' },
      },
      overnightInVehicle: {
        level: 'conditional',
        label: { sv: 'Beror på plats – förbjudet kl. 00–06 i kustens naturreservat', en: 'Depends – banned 00:00–06:00 in coastal reserves' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på offentlig plats & badplatser (18 §)', en: 'No – banned in public areas & beaches (§ 18)' },
      },
    },
    ordinanceQuote: {
      sv: 'Båstads allmänna lokala ordningsföreskrifter, 18 §: "Camping får inte ske på offentlig plats eller plats som jämställs med offentlig." (Enligt 3 § ingår bl.a. allmänna badplatser, idrottsplatser och lekplatser.)',
      en: 'Båstad local ordinances, § 18: "Camping is not permitted in public areas or areas equated with public areas." (Under § 3 this includes public beaches, sports grounds, and playgrounds.)',
    },
    parkingOvernight: {
      sv: 'Ren parkering dagtid (och upp till 24 timmar på vardagar) följer skyltningen på plats. I kustens naturreservat på Bjärehalvön (t.ex. Södra Bjärekusten) förbjuder reservatsreglerna uppställning och nattparkering av husbil mellan kl. 00.00 och 06.00.',
      en: 'Standard parking follows posted signs and the 24-hour weekday rule. In coastal nature reserves on the Bjäre Peninsula (such as Södra Bjärekusten), reserve rules prohibit overnight motorhome parking between 00:00 and 06:00.',
    },
    campingPublicSpace: {
      sv: 'Helt förbjudet på offentlig plats, badplatser, lekplatser och idrottsplatser enligt 18 § och 3 §. Det innebär inga markiser, utemöbler eller fricamping – använd ställplatser eller campingar kring Båstad och Torekov.',
      en: 'Strictly prohibited in public spaces, beaches, playgrounds, and sports grounds under §§ 18 and 3. No awnings, chairs, or wild camping—use pitches or campsites around Båstad and Torekov.',
    },
    zones: [
      {
        id: 'bastad-bjare-naturreservat',
        name: { sv: 'Bjärehalvöns kust och naturreservat (t.ex. Södra Bjärekusten)', en: 'Bjäre Peninsula coast & nature reserves' },
        description: {
          sv: 'Reservatsföreskrifter förbjuder nattparkering (kl. 00.00–06.00) av husbil och husvagn på parkeringsplatser inom reservaten.',
          en: 'Nature reserve regulations prohibit overnight parking (00:00–06:00) of motorhomes and caravans in reserve parking lots.',
        },
        status: 'strict_ban',
        lat: 56.4259,
        lng: 12.6345,
      },
      {
        id: 'bastad-hamnar',
        name: { sv: 'Badplatser och hamnområden (Båstad & Torekov)', en: 'Beaches & harbors (Båstad & Torekov)' },
        description: {
          sv: 'Omfattas av campingförbudet i 18 § / 3 §. Använd utmärkta ställplatser eller campingplatser för övernattning.',
          en: 'Covered by the § 18 / § 3 camping ban. Use designated pitches or campsites for overnight stays.',
        },
        status: 'restricted_zones',
        lat: 56.4342,
        lng: 12.8384,
      },
    ],
    sourceUrl: 'https://www.bastad.se',
    sourceLabel: { sv: 'Båstads kommun – Allmänna lokala ordningsföreskrifter (18 §)', en: 'Båstad Municipality – Local ordinances (§ 18)' },
    lastVerified: '2026-12-29',
  },

  // Tanum (1435)
  '1435': {
    status: 'restricted_zones',
    summary: {
      sv: 'Camping är förbjudet på offentlig plats och i känsliga kustmiljöer kring Grebbestad, Fjällbacka och Hamburgsund.',
      en: 'Camping is banned in public areas and sensitive coastal environments around Grebbestad, Fjällbacka, and Hamburgsund.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – oftast max 24 timmar på kommunala P-platser', en: 'Yes – typically max 24h on municipal lots' },
      },
      overnightInVehicle: {
        level: 'conditional',
        label: { sv: 'Beror på plats – hård tillsyn i kustsamhällena', en: 'Depends – strict enforcement in coastal towns' },
      },
      campingPublic: {
        level: 'forbidden',
        label: { sv: 'Nej – förbjudet på offentlig plats och kustmiljöer', en: 'No – banned in public & sensitive coastal areas' },
      },
    },
    ordinanceQuote: {
      sv: 'Tanums lokala ordnings- och miljöföreskrifter förbjuder camping på offentlig plats samt uppställning för campingändamål i känsliga kust- och naturmiljöer.',
      en: 'Tanum local public-order and environmental ordinances ban camping in public spaces and sensitive coastal/natural environments.',
    },
    parkingOvernight: {
      sv: 'På kommunala P-platser gäller normalt max 24 timmar om inte kortare tid skyltas. I kustsamhällena (Grebbestad, Fjällbacka, Hamburgsund) är det trångt och hårt övervakat sommartid – välj officiell ställplats.',
      en: 'Municipal parking lots typically allow max 24 hours unless shorter limits are posted. Coastal towns (Grebbestad, Fjällbacka, Hamburgsund) are tight and actively enforced in summer—use official pitches.',
    },
    campingPublicSpace: {
      sv: 'Uppställning för campingändamål (markis, stolar, grill) får inte ske på offentlig plats eller i känsliga kust- och naturmiljöer.',
      en: 'Setting up for camping (awnings, chairs, grills) is prohibited in public areas and sensitive coastal/natural environments.',
    },
    zones: [
      {
        id: 'tanum-kusten',
        name: { sv: 'Grebbestad, Fjällbacka & Hamburgsund', en: 'Grebbestad, Fjällbacka & Hamburgsund' },
        description: {
          sv: 'Populära kustsamhällen med trånga gator och noggrann parkeringsövervakning. Använd officiella ställplatser eller campingar.',
          en: 'Popular coastal towns with narrow streets and active parking enforcement. Use official pitches or campsites.',
        },
        status: 'restricted_zones',
        lat: 58.6869,
        lng: 11.2584,
      },
    ],
    sourceUrl: 'https://www.tanum.se',
    sourceLabel: { sv: 'Tanums kommun – Föreskrifter och parkering', en: 'Tanum Municipality – Ordinances & parking' },
    lastVerified: '2026-12-29',
  },

  // Berg (2326)
  '2326': {
    status: 'standard',
    summary: {
      sv: 'Bergs kommun har inga särskilda lokala campingförbud utöver Sveriges nationella grundregler och skyltning på plats.',
      en: 'Berg Municipality has no extra local camping bans beyond Sweden’s general national laws and posted signs.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – 24-timmarsregeln på vardagar (följ skyltar)', en: 'Yes – 24h weekday rule (follow signs)' },
      },
      overnightInVehicle: {
        level: 'allowed',
        label: { sv: 'Ja – tillåtet på vanlig P-plats och rastplats', en: 'Yes – allowed on regular lots & rest areas' },
      },
      campingPublic: {
        level: 'conditional',
        label: { sv: 'Inga extra kommunförbud – men ingen husbil i naturen', en: 'No extra local bans – but stay off natural ground' },
      },
    },
    ordinanceQuote: {
      sv: 'Bergs kommun saknar särskilt campingförbud i sina lokala ordningsföreskrifter. Trafikförordningen (24-timmarsregeln) och terrängkörningslagen gäller.',
      en: 'Berg Municipality has no special camping ban in its local ordinances. National traffic laws (24-hour rule) and off-road driving laws apply.',
    },
    parkingOvernight: {
      sv: 'Nationella grundregler gäller: upp till 24 timmar på vardagar (längre över helger) på allmän väg, P-plats och statliga rastplatser, om inte lokala skyltar anger något annat.',
      en: 'National basic rules apply: up to 24 hours on weekdays (longer on weekends) on public roads, parking lots, and rest areas, unless road signs state otherwise.',
    },
    campingPublicSpace: {
      sv: 'Inga särskilda lokala campingförbud i ordningsföreskrifterna, men tänk på att terrängkörningslagen gäller strikt (ingen husbil på naturmark) och att enskilda vägar kräver markägarens tillstånd.',
      en: 'No extra local camping bans in ordinances, but off-road driving laws apply strictly (never park on natural ground) and private roads require landowner permission.',
    },
    zones: [],
    sourceUrl: 'https://www.berg.se',
    sourceLabel: { sv: 'Bergs kommun – Officiell webbplats', en: 'Berg Municipality – Official website' },
    lastVerified: '2026-12-29',
  },

  // Bräcke (2305)
  '2305': {
    status: 'standard',
    summary: {
      sv: 'Bräcke kommun saknar särskilda lokala campingförbud i sina ordningsföreskrifter – nationella trafik- och naturregler gäller.',
      en: 'Bräcke Municipality has no extra local camping bans in its ordinances—Sweden’s national traffic and nature laws apply.',
    },
    verdicts: {
      dayParking: {
        level: 'allowed',
        label: { sv: 'Ja – 24-timmarsregeln på vardagar (följ skyltar)', en: 'Yes – 24h weekday rule (follow signs)' },
      },
      overnightInVehicle: {
        level: 'allowed',
        label: { sv: 'Ja – tillåtet på vanlig P-plats och rastplats', en: 'Yes – allowed on regular lots & rest areas' },
      },
      campingPublic: {
        level: 'conditional',
        label: { sv: 'Inga extra kommunförbud – men håll dig på väg/P-plats', en: 'No extra local bans – stay on roads/lots' },
      },
    },
    ordinanceQuote: {
      sv: 'Bräcke kommun saknar särskilt campingförbud i sina lokala ordningsföreskrifter. Trafikförordningen och terrängkörningslagen gäller.',
      en: 'Bräcke Municipality has no special camping ban in its local ordinances. National traffic and off-road driving laws apply.',
    },
    parkingOvernight: {
      sv: '24-timmarsregeln på vardagar gäller på allmän plats och rastplatser så länge skyltar på plats inte säger annat.',
      en: 'The 24-hour weekday rule applies in public parking and rest areas unless local signs say otherwise.',
    },
    campingPublicSpace: {
      sv: 'Inga extra kommunala ordningsförbud utöver grundreglerna, men följ alltid terrängkörningslagen (håll dig på väg/P-plats) och visa hänsyn nära bostäder.',
      en: 'No extra municipal bans beyond basic rules, but always follow off-road driving laws (stay on roads/lots) and be considerate near homes.',
    },
    zones: [],
    sourceUrl: 'https://www.bracke.se',
    sourceLabel: { sv: 'Bräcke kommun – Officiell webbplats', en: 'Bräcke Municipality – Official website' },
    lastVerified: '2026-12-29',
  },
};
