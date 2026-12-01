-- LocalLoop demo data: real places around BMSIT&M, Avalahalli (Bengaluru)
-- Run AFTER schema.sql:  psql localloop -f database/seed.sql
-- All demo accounts use the password:  password123
--   Explorer:        aman@localloop.dev
--   Business owner:  owner@localloop.dev   (owns "The Chai & Code Cafe", the only fictional demo listing)
--
-- Coordinates: BMSIT&M is exact; most local shops/PGs are APPROXIMATE (placed from distances
-- described by students). To fix a pin, open the place in Google Maps, copy its latitude/longitude
-- and change the ST_MakePoint(longitude, latitude) values below.
-- Photos: put your own photos in frontend/images/places/<name>.jpg (see the README there).

TRUNCATE place_interactions, saved_places, votes, comments, posts, events,
         offers, places, users RESTART IDENTITY CASCADE;

-- USERS
INSERT INTO users (name, email, password_hash, role, interests) VALUES
  ('Aman Kumar Singh', 'aman@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'explorer', '{"campus","food","study"}'),
  ('Priya Nair', 'priya@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'explorer', '{"outdoors","food"}'),
  ('Rahul Verma', 'rahul@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'explorer', '{"sports","food"}'),
  ('Chai & Code (Owner)', 'owner@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'business', '{}'),
  ('Rohan Shetty', 'rohan@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'explorer', '{"stay","shopping"}'),
  ('Sneha Rao', 'sneha@localloop.dev', 'pbkdf2_sha256$260000$616855725c54135e41fa98e90bf27dbe$b9042c65179ea2d6b8e8ad07c6fe781051b0e1c7069adb2eff6def30e51ba931', 'explorer', '{"study","campus"}');

-- PLACES
INSERT INTO places (owner_id, name, category, description, address, location, avg_price, tags, opening_hours, image_url) VALUES
  (4, 'The Chai & Code Cafe', 'cafe', 'DEMO LISTING (fictional business used to show the owner dashboard). Laptop-friendly cafe with chai, coffee and quick bites.', 'Demo listing, near BMSIT', ST_SetSRID(ST_MakePoint(77.570577, 13.134543), 4326)::geography, 120, '{"wifi","student-discount","charging","demo"}', '8:00 AM - 11:30 PM', '../images/places/chai-code.jpg'),
  (NULL, 'Lab Block', 'campus', 'Engineering block with most of the department labs. The Lab Block Cafeteria is here too.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.568087, 13.133645), 4326)::geography, NULL, '{"labs","engineering-block","cafeteria-nearby"}', NULL, '../images/places/lab-block.jpg'),
  (NULL, 'BSN Block', 'campus', 'One of the four engineering blocks with classrooms and department offices.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.567625, 13.132746), 4326)::geography, NULL, '{"classrooms","engineering-block"}', NULL, '../images/places/bsn-block.jpg'),
  (NULL, 'Academic Block', 'campus', 'Main engineering academic block with classrooms and staff rooms.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.568732, 13.133195), 4326)::geography, NULL, '{"classrooms","engineering-block"}', NULL, '../images/places/academic-block.jpg'),
  (NULL, 'Silver Jubilee Block', 'campus', 'Newer engineering block on campus with classrooms and seminar halls.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.568548, 13.132297), 4326)::geography, NULL, '{"classrooms","seminar-hall","engineering-block"}', NULL, '../images/places/silver-jubilee-block.jpg'),
  (NULL, 'Architecture Block', 'campus', 'Separate block for the School of Architecture: studios and classrooms.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.567349, 13.134094), 4326)::geography, NULL, '{"architecture","studios"}', NULL, '../images/places/architecture-block.jpg'),
  (NULL, 'Lab Block Cafeteria', 'campus', 'Campus cafeteria in the Lab Block. Quick snacks, meals, tea and coffee between classes. A favourite hangout.', 'Lab Block, BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.567948, 13.133779), 4326)::geography, 60, '{"cafeteria","hangout","snacks","budget"}', 'Campus hours', '../images/places/lab-block-cafeteria.jpg'),
  (NULL, 'Kuteera', 'campus', 'Popular campus hangout spot to sit with friends between classes.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.568179, 13.132567), 4326)::geography, NULL, '{"hangout","seating","chill"}', 'Campus hours', '../images/places/kuteera.jpg'),
  (NULL, 'Nandini Parlour', 'campus', 'Nandini milk parlour on campus: milkshakes, flavoured milk, ice cream and snacks. Classic hangout point.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.569009, 13.132926), 4326)::geography, 40, '{"hangout","milkshakes","ice-cream","budget"}', 'Campus hours', '../images/places/nandini-parlour.jpg'),
  (NULL, 'Basketball Court', 'campus', 'Campus basketball court: evening games, practice and hanging out.', 'BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.567902, 13.132028), 4326)::geography, NULL, '{"sports","hangout","basketball"}', 'Campus hours', '../images/places/basketball-court.jpg'),
  (NULL, 'Green Campus Benches', 'campus', 'Benches all around the green campus. You can almost always find a quiet place to sit, study or chat.', 'Across BMSIT&M campus', ST_SetSRID(ST_MakePoint(77.567164, 13.133375), 4326)::geography, NULL, '{"seating","quiet","green","study"}', 'Campus hours', '../images/places/green-benches.jpg'),
  (NULL, 'Lotus Bay Restaurant', 'food', 'Good-vibes restaurant near campus with music and a chill ambience. Serves both North and South Indian food. Standard prices: not too high, not too low.', 'Near BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.573252, 13.129333), 4326)::geography, 250, '{"north-indian","south-indian","music","group-hangout","family"}', NULL, '../images/places/lotus-bay.jpg'),
  (NULL, 'Raghav Chat Bhandar (RCB)', 'food', 'Local snack spot, fondly called RCB. Hostellers often make one meal of the day here: samosa, kachori, chole bhature, vada pav, plus juice, tea and coffee. A budget option.', 'Near BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.571223, 13.134363), 4326)::geography, 60, '{"snacks","chaat","budget","samosa","vada-pav","juice","tea"}', NULL, '../images/places/raghav-chat.jpg'),
  (NULL, 'Om Momos', 'food', 'Chinese food and many different kinds of momos. Go-to when you''re craving momos.', 'Near Nagenahalli Gate', ST_SetSRID(ST_MakePoint(77.579064, 13.122775), 4326)::geography, 120, '{"momos","chinese","budget"}', NULL, '../images/places/om-momos.jpg'),
  (NULL, 'Village Market', 'shopping', 'Decent, big grocery and convenience store with almost every essential you need. About 1 km from BMSIT, very useful for hostellers.', 'About 1 km from BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.575097, 13.127267), 4326)::geography, NULL, '{"groceries","daily-needs","essentials","hostellers"}', NULL, '../images/places/village-market.jpg'),
  (NULL, 'The Big Market', 'shopping', 'Bigger store with a better collection than Village Market, but farther: about 2.5 km from college. Worth it for a big monthly shop.', 'Singanayakanahalli, Doddaballapur Road', ST_SetSRID(ST_MakePoint(77.551391, 13.148377), 4326)::geography, NULL, '{"groceries","supermarket","more-variety"}', NULL, '../images/places/big-market.jpg'),
  (NULL, 'RMZ Galleria Mall', 'shopping', 'Shopping mall in Yelahanka New Town with a multiplex, food court and supermarket.', 'Yelahanka New Town', ST_SetSRID(ST_MakePoint(77.5963, 13.1007), 4326)::geography, 300, '{"mall","movies","food-court"}', '10:00 AM - 10:00 PM', '../images/places/rmz-galleria.jpg'),
  (NULL, 'Printout Shop (next to Feken)', 'services', 'Printout-only shop opposite college, known as the shop next to Feken. Quick prints for assignments.', 'Opposite BMSIT main gate', ST_SetSRID(ST_MakePoint(77.570393, 13.133645), 4326)::geography, NULL, '{"printout","quick","opposite-college"}', NULL, '../images/places/printout-feken.jpg'),
  (NULL, 'Stationery & Printout (Mandir lane)', 'services', 'Full-fledged stationery and printout shop in the lane beside the 2nd mandir. Very useful during CCA and report submissions when the college''s inner stationery is crowded.', 'Lane beside the 2nd mandir, near BMSIT', ST_SetSRID(ST_MakePoint(77.570854, 13.131489), 4326)::geography, NULL, '{"stationery","printout","binding","reports","cca"}', NULL, '../images/places/stationery-mandir-lane.jpg'),
  (NULL, 'Comfort World PG', 'stay', 'PG hostel near the campus area. Boys and girls PGs are available around BMSIT.', 'Near BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.571961, 13.135351), 4326)::geography, NULL, '{"pg","hostel","near-campus"}', NULL, '../images/places/pg-comfort-world.jpg'),
  (NULL, 'Om Sai PG', 'stay', 'PG hostel near the campus area. Boys and girls PGs are available around BMSIT.', 'Near BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.570762, 13.13598), 4326)::geography, NULL, '{"pg","hostel","near-campus"}', NULL, '../images/places/pg-om-sai.jpg'),
  (NULL, 'Study Home PG', 'stay', 'PG hostel near the campus area. Boys and girls PGs are available around BMSIT.', 'Near BMSIT, Avalahalli', ST_SetSRID(ST_MakePoint(77.57233, 13.13086), 4326)::geography, NULL, '{"pg","hostel","near-campus"}', NULL, '../images/places/pg-study-home.jpg'),
  (NULL, 'Ramky One North', 'stay', 'The best apartment option right next to college: a large gated community with 2 and 3 BHK flats, opposite BMSIT on Doddaballapur Main Road.', 'Opp. BMSIT, Doddaballapur Main Road, Avalahalli', ST_SetSRID(ST_MakePoint(77.571961, 13.134184), 4326)::geography, NULL, '{"apartments","gated-community","2bhk","3bhk","opposite-college"}', NULL, '../images/places/ramky-one-north.jpg'),
  (NULL, 'SLV Fedora', 'stay', 'Apartment complex with 2 and 3 BHK flats, opposite BMSIT College.', 'Avalahalli Village, opp. BMSIT', ST_SetSRID(ST_MakePoint(77.57233, 13.132567), 4326)::geography, NULL, '{"apartments","2bhk","3bhk"}', NULL, '../images/places/slv-fedora.jpg'),
  (NULL, 'Shriram Suhaana', 'stay', 'Apartment community in Avalahalli - Yelahanka with 2 BHK and larger flats.', 'Avalahalli - Yelahanka', ST_SetSRID(ST_MakePoint(77.577219, 13.125021), 4326)::geography, NULL, '{"apartments","gated-community"}', NULL, '../images/places/shriram-suhaana.jpg'),
  (NULL, 'Vajram Tiara', 'stay', 'Apartment project on Doddaballapur Road near Avalahalli.', 'Doddaballapur Main Road, Avalahalli', ST_SetSRID(ST_MakePoint(77.574913, 13.128614), 4326)::geography, NULL, '{"apartments","gated-community"}', NULL, '../images/places/vajram-tiara.jpg'),
  (NULL, 'Park opposite Village Market', 'outdoors', 'Small park opposite Village Market. Good for evening walks and to chill.', 'Opposite Village Market, Avalahalli', ST_SetSRID(ST_MakePoint(77.575466, 13.126997), 4326)::geography, NULL, '{"park","evening-walk","chill","free"}', NULL, '../images/places/park-village-market.jpg'),
  (NULL, 'Nagenahalli Park', 'outdoors', 'Bigger park in Nagenahalli, a bit farther from college. Note: no lights at night time, so go before dark.', 'Nagenahalli', ST_SetSRID(ST_MakePoint(77.580447, 13.121877), 4326)::geography, NULL, '{"park","walking","bigger","no-lights-at-night","free"}', NULL, '../images/places/nagenahalli-park.jpg');

-- OFFERS (only on the fictional demo business)
INSERT INTO offers (place_id, title, description, valid_until) VALUES
  (1, '15% off with college ID', 'Demo offer: show your college ID at the counter.', CURRENT_DATE + 60),
  (1, 'Exam Fuel Combo - Rs 99', 'Demo offer: chai + Maggi + cookie during exam weeks.', CURRENT_DATE + 20);

-- EVENTS (dates are relative to the day you load the data)
INSERT INTO events (organizer_id, place_id, title, description, starts_at, ends_at, location) VALUES
  (1, 8, 'Hackathon team-up meetup', 'Looking for teammates for the next college hackathon? Meet at Kuteera after classes.', date_trunc('day', now()) + interval '2 days 16 hours', date_trunc('day', now()) + interval '2 days 17 hours 30 minutes', (SELECT location FROM places WHERE id = 8)),
  (3, 10, '3v3 basketball evening', 'Friendly 3v3 games at the campus court. All levels welcome.', date_trunc('day', now()) + interval '1 day 17 hours', date_trunc('day', now()) + interval '1 day 19 hours', (SELECT location FROM places WHERE id = 10)),
  (6, 11, 'Group study before CCA', 'Quiet group study on the green campus benches. Bring your notes.', date_trunc('day', now()) + interval '3 days 14 hours', date_trunc('day', now()) + interval '3 days 17 hours', (SELECT location FROM places WHERE id = 11)),
  (2, 27, 'Evening walk and park clean-up', 'Short clean-up at the park opposite Village Market, then a walk. Bags provided.', date_trunc('day', now()) + interval '4 days 17 hours', date_trunc('day', now()) + interval '4 days 18 hours 30 minutes', (SELECT location FROM places WHERE id = 27)),
  (4, 1, 'Demo: open mic night', 'Demo event hosted by the demo business account.', date_trunc('day', now()) + interval '5 days 19 hours', date_trunc('day', now()) + interval '5 days 21 hours', (SELECT location FROM places WHERE id = 1));

-- POSTS (campus guide + local tips)
INSERT INTO posts (author_id, place_id, title, body, category, location, created_at) VALUES
  (6, 4, 'BMSIT campus guide: which block is where?', 'Engineering has 4 blocks: Lab Block, BSN Block, Academic Block and Silver Jubilee Block. Architecture has its own separate block. First-years: check your timetable for the block name, and use the map in LocalLoop to find it.', 'campus', (SELECT location FROM places WHERE id = 4), now() - interval '30 hours'),
  (1, 8, 'Best hangout spots on campus', 'Kuteera, Nandini Parlour, the Basketball Court and the Lab Block Cafeteria. And there are benches all around the green campus, so you can always find a place to sit.', 'campus', (SELECT location FROM places WHERE id = 8), now() - interval '20 hours'),
  (6, 19, 'Need printouts during CCA? Skip the campus rush', 'The college''s inner stationery gets very crowded around CCA and report submissions. Opposite college there''s the printout-only shop next to Feken, and the lane beside the 2nd mandir has a full stationery + printout shop.', 'campus', (SELECT location FROM places WHERE id = 19), now() - interval '8 hours'),
  (5, 23, 'Flats near BMSIT: where to look', 'If you want an apartment instead of a PG, Ramky One North is the closest good option, right opposite college. Also check SLV Fedora, Shriram Suhaana and Vajram Tiara nearby.', 'recommendation', (SELECT location FROM places WHERE id = 23), now() - interval '50 hours'),
  (5, 20, 'PGs near campus (boys and girls)', 'Comfort World, Om Sai and Study Home are PG options near the campus area. Both boys and girls PGs are available. Visit and check food and Wi-Fi before paying advance.', 'discussion', (SELECT location FROM places WHERE id = 20), now() - interval '44 hours'),
  (3, 13, 'RCB = Raghav Chat Bhandar, not the cricket team', 'Budget option near college. Samosa, kachori, chole bhature, vada pav, plus juice, tea and coffee. Many hostellers skip one mess meal and eat here instead.', 'recommendation', (SELECT location FROM places WHERE id = 13), now() - interval '6 hours'),
  (2, 12, 'Lotus Bay for a proper dinner with friends', 'Music, chill vibes, North and South Indian both. Prices are standard, not too high and not too low. Good for birthdays.', 'recommendation', (SELECT location FROM places WHERE id = 12), now() - interval '26 hours'),
  (3, 14, 'Om Momos near Nagenahalli Gate', 'If you want Chinese or different varieties of momos, this is the place.', 'recommendation', (SELECT location FROM places WHERE id = 14), now() - interval '12 hours'),
  (5, 15, 'Village Market vs The Big Market?', 'Village Market is about 1 km from college and has almost everything. The Big Market is about 2.5 km away but has a better collection. Village Market for daily needs, Big Market for the monthly shop.', 'discussion', (SELECT location FROM places WHERE id = 15), now() - interval '4 hours'),
  (2, 28, 'Nagenahalli park has no lights at night', 'Bigger and nicer than the park opposite Village Market, but there are no lights after dark. Go before 6:30 PM, especially if you''re alone.', 'issue', (SELECT location FROM places WHERE id = 28), now() - interval '3 hours'),
  (1, NULL, 'Selling: Engineering Graphics drafter + sheets', 'Used for one semester, good condition. Rs 300. Comment if interested.', 'marketplace', ST_SetSRID(ST_MakePoint(77.569194, 13.133465), 4326)::geography, now() - interval '9 hours'),
  (3, 10, 'Anyone up for basketball after 5 today?', 'Need 3 more for a 3v3 at the campus court.', 'collab', (SELECT location FROM places WHERE id = 10), now() - interval '2 hours');

-- VOTES (+1 / -1, one per user per post)
INSERT INTO votes (user_id, post_id, value) VALUES
  (1,1,1),(2,1,1),(3,1,1),(5,1,1),(4,1,1),
  (2,2,1),(3,2,1),(6,2,1),(5,2,1),
  (1,3,1),(2,3,1),(3,3,1),(5,3,1),
  (1,4,1),(2,4,1),(6,4,1),
  (1,5,1),(6,5,1),(3,5,1),
  (1,6,1),(2,6,1),(5,6,1),(6,6,1),(4,6,1),
  (1,7,1),(3,7,1),(6,7,1),
  (1,8,1),(6,8,1),
  (1,9,1),(3,9,1),(6,9,1),
  (1,10,1),(3,10,1),(5,10,1),(6,10,1),
  (6,11,1),(3,11,-1),
  (1,12,1);

-- COMMENTS (parent_id makes a reply to another comment)
INSERT INTO comments (post_id, author_id, parent_id, body) VALUES
  (1, 2, NULL, 'Where is the Architecture block exactly?'),
  (1, 6, 1,    'It is a separate block, check the campus pins on the map.'),
  (2, 3, NULL, 'Nandini milkshake after labs is a must.'),
  (3, 1, NULL, 'The mandir lane shop also does spiral binding for reports.'),
  (6, 1, NULL, 'Chole bhature there is the best budget meal around.'),
  (6, 2, 5,    'Agreed, and the masala chai.'),
  (9, 6, NULL, 'Village Market is enough for most things honestly.'),
  (10, 3, NULL, 'Same experience. The park opposite Village Market is safer in the evening.');

-- SAVED PLACES
INSERT INTO saved_places (user_id, place_id) VALUES (1,13),(1,7),(2,12),(6,11),(5,15),(3,10),(5,23);

-- PLACE INTERACTIONS (14 days of demo activity: owner analytics + "popular" ranking)
INSERT INTO place_interactions (place_id, user_id, action, created_at)
SELECT p.place_id, NULL, p.action, now() - (random() * interval '14 days')
FROM (VALUES (1,'view',220),(1,'save',30),(1,'directions',55),(1,'call',10),(1,'offer_claim',24),
             (13,'view',190),(7,'view',170),(15,'view',150),(9,'view',140),
             (8,'view',120),(19,'view',110),(12,'view',100),(14,'view',90),
             (23,'view',80),(18,'view',75),(10,'view',70),(20,'view',60),
             (16,'view',55),(27,'view',45),(21,'view',40),(22,'view',35),
             (11,'view',35),(4,'view',30),(28,'view',25))
     AS p(place_id, action, n),
     LATERAL generate_series(1, p.n);
