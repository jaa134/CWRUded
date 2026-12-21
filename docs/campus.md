# Campus data and imagery

CWRUded uses real building footprints and photos to illustrate a fictional week. Always check official campus resources for current opening hours, building access and room reservations.

## Buildings and floors

The [university campus map](https://case.edu/facilities/sites/default/files/2024-11/5037-01%20Campus%20Map%201024.pdf) and OpenStreetMap informed the directory. The following references helped identify particular study spaces. The labels cover selected areas and may omit parts of buildings.

| Place                                                           | Spaces highlighted in the demo                                  | Reference                                                                                                                                                                                                           |
| --------------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kelvin Smith Library                                            | Basement (lower level), first, second and third floors          | [Floor maps](https://case.edu/library/spaces/interactive-map) and [room reservations](https://case.edu/library/spaces/reserve-room-ksl)                                                                             |
| Sears think[box]                                                | All seven floors, from community space to the startup incubator | [Floor guide](https://case.edu/thinkbox/about)                                                                                                                                                                      |
| Tinkham Veale University Center                                 | Smith Commons, dining and ballroom                              | [Booking guide](https://case.edu/universitycenter/sites/default/files/2026-03/TVUC_BookingGuide26.pdf)                                                                                                              |
| Thwing Center                                                   | Lounge, atrium and ballroom                                     | [Student Centers](https://case.edu/studentlife/studentcenters/programming-spaces/thwing-student-center) and [student study guide](https://observer.case.edu/a-letter-to-those-interested-in-new-study-spots/)       |
| Nord Hall, Peter B. Lewis Building, Mandel School and Gund Hall | Study spaces, lounges and the law student center                | [College of Arts and Sciences guide](https://artsci.case.edu/news/hidden-gems-places-to-study-off-the-beaten-path/)                                                                                                 |
| Wyant Athletic and Wellness Center                              | Weight room and Gray Study Commons                              | [CWRU Newsroom](https://case.edu/news/case-western-reserve-dedicate-student-study-space-wyant-athletic-and-wellness-center-long-time-coach-and-athletics-administrator-nancy-gray)                                  |
| Fribley Commons                                                 | Dining and meeting spaces                                       | [Renovation overview](https://case.edu/news/fribley-dining-commons-now-open-following-complete-transformation)                                                                                                      |
| Crawford Hall and Tomlinson Hall                                | Study seating and campus dining                                 | [Study guide](https://observer.case.edu/a-letter-to-those-interested-in-new-study-spots/) and [dining changes](https://observer.case.edu/tomlinson-hall-unveils-renovated-first-floor-and-expanded-dining-options/) |
| A.W. Smith, Bingham and Millis                                  | Selected floors and corridors                                   | [CWRU floor landmarks](https://case.edu/news/find-bottle-filling-stations-campus)                                                                                                                                   |

The [university classroom list](https://case.edu/utech/departments/mediavision/technology-enhanced-classroom-tec/list-classrooms) includes room numbers for Nord, Glennan, Clark, Haydn, Mather Memorial and other academic buildings. The [Weatherhead study room guide](https://case.edu/weatherhead/about/facilities/peter-b-lewis-building/study-rooms), [Allen Library guide](https://case.edu/chslibrary/about-us/allen-memorial-medical-library) and [Health Education Campus guide](https://hec.case.edu/campus-information/dining-and-study-spaces) describe additional spaces.

For 17 residence halls, the demo models only shared spaces, such as lounges and laundry rooms. The links in each hall’s details open its University Housing page. Examples include [Clarke Tower](https://case.edu/housing/facilities/first-year-buildings/clarke-tower) and [Taplin House](https://case.edu/housing/facilities/first-year-buildings/taplin-house). The demo assumes access restrictions for residence halls, Samson Pavilion, Denison Hall and Wolstein Research Building. These places are excluded from automatic suggestions.

The simulated readings assume equal capacity across a building’s featured spaces. A floor’s popularity changes throughout the day. A scheduled event can shift more people toward a particular floor. Rounding can make the average of the displayed percentages differ slightly from the building value.

## Finding an entrance

[Directory entries](../app/data/locations.ts) link to 62 markers on the [CWRU map](https://map.case.edu/?id=2244). Search also recognizes 42 building codes used in the student information system. The [Cleveland Museum of Art](https://www.clevelandart.org/plan-your-visit/directions-and-parking), [Cleveland Botanical Garden](https://holdenfg.org/cleveland-botanical-garden/), [moCa Cleveland](https://www.mocacleveland.org/visit) and [Severance Music Center](https://www.clevelandorchestra.com/visit/severance-music-center/parking-and-directions) publish their own visitor information.

The in-app route preview uses a [local path network](../app/data/walkways.json) adapted from the same OpenStreetMap data as the campus map. Some paths have limited coverage of stairs, shelter and entrance restrictions. The demo cannot verify accessible routes or current construction. Estimated noise and facilities are fictional.

The external link for walking directions sends the destination to Google Maps when you follow the link. For a large site, a street address may take you to a different side of the building. Check posted signs for entrance changes and accessible routes.

All 70 places have a local photo and a thumbnail. These three views benefit from a little context. The building names open the corresponding markers on the CWRU map.

| Building                                                          | Code | What to look for                                                                                                                                                                                                                                                              |
| ----------------------------------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Wade Commons](https://map.case.edu/?id=2244#!m/1046492)          | WADE | 11451 Juniper Road. The [walkway photo](https://www.cleveland19.com/story/26074393/increased-security-at-cwru-after-students-robbed/) shows the low building beyond the trees. The [North Area Office](https://case.edu/housing/services/residential-area-offices) is inside. |
| [Bingham Building](https://map.case.edu/?id=2244#!m/1046175)      | BING | 2104 Adelbert Road, on the Case Quad near A.W. Smith. The [university archives](https://case.edu/its/archives/Buildings/binmec.htm) show the original façade.                                                                                                                 |
| [Millis Science Center](https://map.case.edu/?id=2244#!m/1046160) | MILL | 2074 Adelbert Road. The glass entrance at [Hovorka Atrium](https://chemistry.case.edu/about/find/) also serves Clapp and DeGrace.                                                                                                                                             |

## Photographs

The [image credits](../public/photo-credits.txt) identify each photo, source, edits and available license. The same credits apply to photos in the README screenshots. For example, the [KSL exterior by Usaf 1832](https://commons.wikimedia.org/wiki/File:Kelvin_Smith_Library_Case_Western_Reserve_University.jpg) is available under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The collection includes 26 Wikimedia Commons photographs, one CC0 photograph from Flickr and 43 other campus, archive and news images. Rights vary. Mary Ann Sullivan permits personal or educational use of her [Clark Hall photographs](https://homepages.bluffton.edu/~SULLIVANM/ohio/cleveland/clark/hunt.html). Some campus, archive and news previews have no stated open license. Confirm permission or replace those images before reuse outside this demo.

## Map and fonts

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The [adapted database](../public/campus.json) is available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The renderer uses estimated heights, simplified outlines and stylized trees. Screenshots and the sharing image show this map.

Notices for [DM Sans](../public/licenses/dm-sans.txt), [Outfit](../public/licenses/outfit.txt) and [Lucide](../public/licenses/lucide.txt) ship with the site.
