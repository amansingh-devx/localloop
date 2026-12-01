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

-- USERS (all demo accounts: password123)
INSERT INTO users (name, username, email, password_hash, role, interests) VALUES
  ('Aman Kumar Singh', 'aman_codes', 'aman@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"campus","food","study"}'),
  ('Priya Nair', 'priya_walks', 'priya@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"outdoors","food"}'),
  ('Rahul Verma', 'rahul_hoops', 'rahul@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"sports","food"}'),
  ('Chai & Code (Owner)', 'chaicode_owner', 'owner@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'business', '{}'),
  ('Rohan Shetty', 'rohan_rents', 'rohan@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"stay","shopping"}'),
  ('Sneha Rao', 'sneha_studies', 'sneha@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"study","campus"}'),
  ('Karthik M', 'karthik_ece', 'karthik@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"campus","services"}'),
  ('Ananya Iyer', 'ananya_arch', 'ananya@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"campus","cafe"}'),
  ('Vikram Gowda', 'vikram_yelahanka', 'vikram@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"outdoors","shopping"}'),
  ('Meghana R', 'meghana_r', 'meghana@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"campus","food"}'),
  ('Farhan Khan', 'farhan_fc', 'farhan@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"sports","food"}'),
  ('Ishita Sharma', 'ishita_cs', 'ishita@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"campus","study"}'),
  ('Arjun Patil', 'arjun_bikes', 'arjun@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"outdoors","sports"}'),
  ('Nikhil Joshi', 'nikhil_pg', 'nikhil@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"stay","food"}'),
  ('Lakshmi Devi', 'lakshmi_resident', 'lakshmi@localloop.dev', 'pbkdf2_sha256$260000$b29f8fc03d72f34ee596d46465ed5e74$1c8d3c8200c4fe95b24dc33b2d21c613c57e43048ec6d1a1a30a81886b9c5ec0', 'explorer', '{"shopping","outdoors"}');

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

-- POSTS
INSERT INTO posts (author_id, place_id, title, body, category, location, created_at) VALUES
  (6, 4, 'Freshers'' survival guide to BMSIT (from a senior)', '1. Engineering has 4 blocks: Lab, BSN, Academic and Silver Jubilee. Architecture has its own block.
2. Carry a printout backup plan for CCA week, the campus stationery gets packed.
3. Nandini Parlour milkshake after labs is a ritual.
4. Green benches all over campus are your best friend for quiet study.
Add your tips below!', 'campus', (SELECT location FROM places WHERE id = 4), now() - interval '30 hours'),
  (7, 2, 'Which labs are in the Lab Block vs the BSN block?', 'First week of the sem and I already walked into the wrong block twice. Is there a list somewhere?', 'campus', (SELECT location FROM places WHERE id = 2), now() - interval '14 hours'),
  (8, 6, 'Architecture folks: studio stays open late during juries', 'If you need to finish models, the studio in the Architecture block is usually open late during jury week. Ask the lab assistant first.', 'campus', (SELECT location FROM places WHERE id = 6), now() - interval '40 hours'),
  (12, 7, 'Lab Block Cafeteria: what''s actually good there?', 'I always end up with the same sandwich. What do you order?', 'campus', (SELECT location FROM places WHERE id = 7), now() - interval '9 hours'),
  (11, 9, 'Nandini badam milk is the best ₹40 you''ll spend on campus', 'Cold badam milk after a 3-hour lab. Nothing beats it.', 'campus', (SELECT location FROM places WHERE id = 9), now() - interval '20 hours'),
  (3, 10, 'Basketball court is free after 5 most days', 'Juniors, the court is mostly free after 5 PM. Come play, we usually have 6-8 people.', 'campus', (SELECT location FROM places WHERE id = 10), now() - interval '26 hours'),
  (10, 5, 'Lost: blue steel water bottle near Silver Jubilee Block', 'Has a LocalLoop sticker on it 😅 Left it on the 2nd floor bench around 2 PM. Please comment if you saw it.', 'campus', (SELECT location FROM places WHERE id = 5), now() - interval '3 hours'),
  (1, 11, 'Where do you study when the library is full during CCA week?', 'Library seats vanish by 9 AM. Where else is quiet on campus?', 'campus', (SELECT location FROM places WHERE id = 11), now() - interval '50 hours'),
  (14, NULL, 'Any medical shop open late near Avalahalli?', 'Friend has a fever and it''s 10 PM. Is anything open near the BMSIT gate or should we go to Yelahanka?', 'discussion', ST_SetSRID(ST_MakePoint(77.567081, 13.129764), 4326)::geography, now() - interval '7 hours'),
  (7, NULL, 'Bus or auto to Yelahanka railway station from BMSIT?', 'Have a train at 7 AM. Is there a bus that early or should I book an auto the night before?', 'discussion', ST_SetSRID(ST_MakePoint(77.571232, 13.132773), 4326)::geography, now() - interval '33 hours'),
  (14, 20, 'Which PG near campus has the best food?', 'Moving out of my current PG next month. Food matters most to me. Comfort World, Om Sai or Study Home?', 'discussion', (SELECT location FROM places WHERE id = 20), now() - interval '60 hours'),
  (11, NULL, 'Haircut under ₹150 near BMSIT?', 'Need a decent haircut without going all the way to Yelahanka. Suggestions?', 'discussion', ST_SetSRID(ST_MakePoint(77.56924, 13.131821), 4326)::geography, now() - interval '44 hours'),
  (13, NULL, 'Cycle repair shop near Avalahalli?', 'Chain keeps slipping. Anyone know a repair shop close to campus?', 'discussion', ST_SetSRID(ST_MakePoint(77.568253, 13.129593), 4326)::geography, now() - interval '80 hours'),
  (12, NULL, 'BMTC buses from BMSIT gate to the city?', 'Which buses go towards Hebbal/Majestic from the BMSIT stop and how frequent are they?', 'discussion', ST_SetSRID(ST_MakePoint(77.56721, 13.135477), 4326)::geography, now() - interval '70 hours'),
  (1, 8, 'Hackathon team-up meetup at Kuteera this week', 'Looking for teammates for the next college hackathon? Meet at Kuteera after classes. Bring your ideas, we''ll form teams on the spot.', 'event', (SELECT location FROM places WHERE id = 8), now() - interval '10 hours'),
  (3, 10, '3v3 basketball evening tomorrow', 'Friendly 3v3 games at the campus court from 5 PM. All levels welcome.', 'event', (SELECT location FROM places WHERE id = 10), now() - interval '5 hours'),
  (2, 27, 'Evening walk + park clean-up this weekend', 'Short clean-up at the park opposite Village Market, then a walk. Bags and gloves provided. 30-45 minutes.', 'event', (SELECT location FROM places WHERE id = 27), now() - interval '22 hours'),
  (12, 4, 'Coding club meetup Friday 4 PM', 'Intro session for first-years: Git, GitHub and how to pick your first project. Academic Block, room on the notice.', 'event', (SELECT location FROM places WHERE id = 4), now() - interval '16 hours'),
  (3, NULL, 'Need 2 more for badminton this evening', 'Have a court booked from 6 to 7 PM near Avalahalli. Intermediate level. Split the court fee.', 'collab', ST_SetSRID(ST_MakePoint(77.568373, 13.128264), 4326)::geography, now() - interval '2 hours'),
  (1, NULL, 'Looking for a frontend teammate for a hackathon', 'Building a hyperlocal app (yes, like this one 😄). Need someone comfortable with HTML/CSS/JS. DM or comment.', 'collab', ST_SetSRID(ST_MakePoint(77.571002, 13.131731), 4326)::geography, now() - interval '28 hours'),
  (2, 27, 'Morning jog buddy? 6 AM, park opposite Village Market', 'Trying to be consistent. Looking for 1-2 people to jog with on weekdays.', 'collab', (SELECT location FROM places WHERE id = 27), now() - interval '48 hours'),
  (6, 11, 'DBMS study group before end-sems', 'Planning 3 sessions this week on the green campus benches. Normalisation, SQL and transactions.', 'collab', (SELECT location FROM places WHERE id = 11), now() - interval '36 hours'),
  (13, NULL, 'Cycling to Nandi Hills this Sunday?', 'Leaving 4:30 AM from BMSIT gate to catch the sunrise. Need decent fitness, it''s a climb. Who''s in?', 'collab', ST_SetSRID(ST_MakePoint(77.567109, 13.137004), 4326)::geography, now() - interval '55 hours'),
  (2, 28, 'Nagenahalli park has no lights at night', 'Bigger and nicer than the park opposite Village Market, but there are no lights after dark. Go before 6:30 PM, especially if you''re alone.', 'issue', (SELECT location FROM places WHERE id = 28), now() - interval '3 hours'),
  (10, NULL, 'Stray dogs near the back lane at night, be careful', 'A pack has been around the back lane after 10 PM for a few days. Walk in groups and avoid running.', 'issue', ST_SetSRID(ST_MakePoint(77.570365, 13.138037), 4326)::geography, now() - interval '18 hours'),
  (15, NULL, 'Water supply cut in Avalahalli tomorrow 10 AM - 4 PM', 'Received a maintenance notice. Store water tonight.', 'issue', ST_SetSRID(ST_MakePoint(77.574534, 13.137741), 4326)::geography, now() - interval '6 hours'),
  (9, NULL, 'Potholes on Doddaballapur Road near the college gate', 'After last night''s rain the stretch near the gate is full of water-filled potholes. Two-wheelers please go slow.', 'issue', ST_SetSRID(ST_MakePoint(77.575088, 13.131767), 4326)::geography, now() - interval '12 hours'),
  (15, 19, 'Garbage piling up near the mandir lane', 'Collection has been irregular this week. Please don''t add more bags till the truck comes.', 'issue', (SELECT location FROM places WHERE id = 19), now() - interval '40 hours'),
  (3, 13, 'RCB = Raghav Chat Bhandar, not the cricket team', 'Budget option near college. Samosa, kachori, chole bhature, vada pav, plus juice, tea and coffee. Many hostellers skip one mess meal and eat here instead.', 'recommendation', (SELECT location FROM places WHERE id = 13), now() - interval '6 hours'),
  (2, 12, 'Lotus Bay for a proper dinner with friends', 'Music, chill vibes, North and South Indian both. Prices are standard, not too high and not too low. Good for birthdays.', 'recommendation', (SELECT location FROM places WHERE id = 12), now() - interval '26 hours'),
  (3, 14, 'Om Momos near Nagenahalli Gate', 'If you want Chinese or different varieties of momos, this is the place.', 'recommendation', (SELECT location FROM places WHERE id = 14), now() - interval '12 hours'),
  (5, 15, 'Village Market vs The Big Market?', 'Village Market is about 1 km from college and has almost everything. The Big Market is about 2.5 km away but has a better collection. Village Market for daily needs, Big Market for the monthly shop.', 'recommendation', (SELECT location FROM places WHERE id = 15), now() - interval '4 hours'),
  (5, 23, 'Flat hunting near BMSIT: start with Ramky One North', 'If you want an apartment instead of a PG, Ramky One North is the closest good option, right opposite college. Also check SLV Fedora, Shriram Suhaana and Vajram Tiara nearby.', 'recommendation', (SELECT location FROM places WHERE id = 23), now() - interval '50 hours'),
  (6, 19, 'Printouts during CCA? Skip the campus rush', 'The college''s inner stationery gets very crowded around CCA and report submissions. Opposite college there''s the printout-only shop next to Feken, and the lane beside the 2nd mandir has a full stationery + printout shop.', 'recommendation', (SELECT location FROM places WHERE id = 19), now() - interval '8 hours'),
  (1, NULL, '[Selling] Engineering Graphics drafter + sheets - ₹300', 'Used for one semester, good condition. Pickup from campus.', 'marketplace', ST_SetSRID(ST_MakePoint(77.566731, 13.132827), 4326)::geography, now() - interval '9 hours'),
  (13, NULL, '[Selling] Hybrid cycle - ₹2,500', 'Good condition, new brake pads. Great for getting around Avalahalli. Can show near BMSIT gate.', 'marketplace', ST_SetSRID(ST_MakePoint(77.57459, 13.130644), 4326)::geography, now() - interval '21 hours'),
  (10, NULL, '[Free] 1st sem textbooks - Maths, Physics, BEE', 'Giving away to any first-year who needs them. Comment and I''ll keep them at the Academic Block.', 'marketplace', ST_SetSRID(ST_MakePoint(77.571859, 13.133968), 4326)::geography, now() - interval '30 hours'),
  (14, NULL, '[Rent] Mini fridge - ₹400/month', 'Moving out, renting my mini fridge to anyone in a PG near campus.', 'marketplace', ST_SetSRID(ST_MakePoint(77.570669, 13.130572), 4326)::geography, now() - interval '65 hours'),
  (7, NULL, '[Wanted] Used scientific calculator fx-991', 'Need one for end-sems, budget ₹500.', 'marketplace', ST_SetSRID(ST_MakePoint(77.568539, 13.133905), 4326)::geography, now() - interval '15 hours');

-- VOTES (+1 / -1, one per user per post)
INSERT INTO votes (user_id, post_id, value) VALUES
  (8,1,1),(2,1,1),(7,1,1),(13,1,1),(15,2,-1),(14,2,1),(1,2,1),(4,2,1),(13,2,1),(6,2,1),(8,2,1),(3,2,1),(2,3,1),(14,3,1),(1,3,1),(15,3,1),(3,3,1),(11,3,-1),(7,3,1),(5,3,1),(13,3,1),(4,3,1),(5,4,1),(11,4,1),(9,4,1),(10,4,1),(4,4,1),(3,4,1),(6,4,1),(7,4,1),(2,4,-1),(15,4,1),(1,4,1),(13,4,1),(8,4,1),(12,5,1),(6,5,-1),(8,5,1),(9,5,-1),(13,5,-1),(2,5,-1),(4,5,1),(15,5,1),(1,5,1),(3,5,1),(14,5,1),(5,5,1),(10,5,1),(8,6,1),(13,6,1),(7,6,1),(15,7,1),(7,7,1),(1,7,1),(3,7,1),(14,7,1),(13,7,1),(9,8,1),(10,8,1),(14,8,1),(4,8,1),(2,8,1),(13,8,-1),(3,8,-1),(8,8,1),(15,8,1),(11,8,1),(6,8,1),(12,8,1),(10,9,1),(15,9,1),(2,9,1),(12,9,1),(9,9,1),(4,9,1),(5,9,1),(11,9,1),(3,9,-1),(1,9,1),(11,10,1),(4,10,1),(13,10,-1),(6,10,1),(14,10,1),(5,10,-1),(9,10,1),(7,11,1),(9,11,1),(1,11,1),(2,11,1),(11,11,1),(3,11,1),(12,11,1),(15,11,1),(13,11,1),(5,11,1),(10,11,1),(4,11,1),(8,11,1),(6,11,1),(1,12,1),(12,12,1),(4,12,1),(7,12,1),(6,12,1),(5,12,1),(6,13,1),(12,13,-1),(15,13,1),(7,13,1),(10,13,1),(9,13,1),(2,13,1),(4,13,1),(5,13,1),(9,14,1),(5,14,1),(11,14,1),(7,14,1),(6,14,1),(13,14,1),(14,14,1),(12,15,1),(7,15,1),(9,15,1),(13,15,1),(15,15,1),(5,15,1),(11,15,1),(8,15,1),(14,15,-1),(3,15,1),(2,15,1),(6,15,1),(14,16,1),(15,16,1),(2,16,1),(11,17,1),(7,17,1),(9,17,1),(15,17,1),(10,17,1),(8,17,1),(13,17,1),(3,17,-1),(14,17,1),(5,17,1),(6,17,1),(7,18,1),(14,18,1),(10,18,1),(1,18,1),(13,18,1),(15,18,1),(8,18,1),(11,18,1),(3,18,1),(1,19,1),(2,19,1),(12,19,1),(8,19,1),(4,19,1),(9,19,1),(11,19,-1),(15,19,-1),(10,19,1),(5,19,1),(7,19,1),(13,19,1),(14,19,1),(4,20,-1),(11,20,1),(14,20,1),(3,20,1),(15,20,1),(6,20,1),(12,20,-1),(10,20,1),(12,21,1),(7,21,1),(3,21,1),(10,21,1),(14,21,1),(1,21,1),(8,21,1),(9,21,1),(5,21,1),(4,22,1),(14,22,1),(9,22,1),(11,22,1),(12,22,1),(8,22,1),(7,22,1),(1,22,-1),(15,22,1),(3,22,-1),(4,23,1),(15,23,1),(12,23,1),(8,23,1),(5,23,1),(4,24,1),(6,24,1),(1,24,1),(13,24,1),(10,24,-1),(14,24,1),(15,24,1),(7,24,1),(5,24,1),(12,24,-1),(11,24,1),(11,25,1),(14,25,-1),(15,25,1),(4,25,-1),(9,25,1),(7,25,1),(8,25,1),(12,25,-1),(3,25,1),(5,25,1),(13,25,1),(2,25,1),(13,26,1),(14,26,1),(11,26,1),(10,26,1),(4,26,-1),(7,26,1),(2,26,1),(2,27,1),(11,27,-1),(1,27,1),(7,27,1),(6,27,1),(5,27,1),(13,27,1),(8,27,1),(15,27,1),(10,27,1),(6,28,1),(7,28,1),(12,28,1),(8,28,-1),(5,28,-1),(7,29,1),(2,29,1),(8,29,1),(10,29,1),(1,29,1),(12,29,1),(9,29,1),(4,30,1),(8,30,1),(5,30,1),(11,30,1),(10,30,1),(15,30,1),(3,30,1),(12,30,1),(13,30,1),(14,30,1),(6,30,1),(1,31,1),(7,31,1),(13,31,1),(9,31,1),(8,31,1),(11,31,-1),(4,31,1),(5,31,-1),(15,31,1),(1,32,1),(11,32,1),(2,32,-1),(4,32,1),(6,32,-1),(12,32,1),(13,32,1),(10,32,1),(15,32,1),(7,32,1),(8,32,1),(11,33,1),(12,33,1),(4,33,-1),(9,33,1),(15,33,1),(3,33,1),(13,33,1),(14,33,1),(7,33,1),(1,34,1),(12,34,1),(8,34,1),(5,34,1),(15,34,1),(11,34,1),(9,34,1),(12,35,1),(3,35,1),(15,35,1),(13,35,1),(2,35,-1),(8,36,1),(2,36,1),(3,36,1),(4,36,1),(2,37,1),(12,37,-1),(4,37,1),(8,37,1),(1,37,1),(9,37,1),(6,37,1),(5,37,1),(7,38,1),(8,38,1),(6,38,1),(11,38,1),(9,38,-1),(11,39,-1),(8,39,1),(5,39,1),(1,39,1),(6,39,1),(4,39,1),(9,39,1),(10,39,1),(2,39,1),(3,39,1);

-- COMMENTS (parent_id = reply to another comment)
INSERT INTO comments (post_id, author_id, parent_id, body, created_at) VALUES
  (1, 10, NULL, 'Adding: download your timetable PDF, the block name is in the room code.', now() - interval '29 hours' + interval '0 minutes'),
  (1, 1, NULL, 'And keep 10 mins buffer between Lab Block and Silver Jubilee, the walk is longer than it looks.', now() - interval '28 hours' + interval '7 minutes'),
  (1, 6, 2, 'Good one, updating the list.', now() - interval '27 hours' + interval '14 minutes'),
  (1, 12, NULL, 'Saving this for my cousin joining next year.', now() - interval '26 hours' + interval '21 minutes'),
  (2, 12, NULL, 'Most department labs are in the Lab Block. Check the notice board at the entrance, it has the floor list.', now() - interval '13 hours' + interval '0 minutes'),
  (2, 7, 5, 'Found it, thanks!', now() - interval '12 hours' + interval '7 minutes'),
  (3, 10, NULL, 'Respect to arch students, you all never sleep 😭', now() - interval '39 hours' + interval '0 minutes'),
  (3, 8, 7, 'Sleep is a myth during juries.', now() - interval '38 hours' + interval '7 minutes'),
  (4, 3, NULL, 'Masala dosa in the morning before it runs out.', now() - interval '8 hours' + interval '0 minutes'),
  (4, 11, NULL, 'Lemon tea + puffs is the evening combo.', now() - interval '7 hours' + interval '7 minutes'),
  (4, 12, 9, 'Trying the dosa tomorrow.', now() - interval '6 hours' + interval '14 minutes'),
  (5, 1, NULL, 'Mango lassi gang reporting.', now() - interval '19 hours' + interval '0 minutes'),
  (5, 6, NULL, 'The ice cream sandwich too!', now() - interval '18 hours' + interval '7 minutes'),
  (6, 11, NULL, 'Is there a ball or do we bring one?', now() - interval '25 hours' + interval '0 minutes'),
  (6, 3, 14, 'Bring one if you can, we have one old ball.', now() - interval '24 hours' + interval '7 minutes'),
  (7, 7, NULL, 'Check with the security desk at the block entrance, they keep lost items.', now() - interval '2 hours' + interval '0 minutes'),
  (8, 6, NULL, 'Green benches behind the blocks are quiet in the afternoons.', now() - interval '49 hours' + interval '0 minutes'),
  (8, 8, NULL, 'Kuteera is nice but gets loud after 4.', now() - interval '48 hours' + interval '7 minutes'),
  (8, 1, 17, 'Benches it is, thanks.', now() - interval '47 hours' + interval '14 minutes'),
  (9, 9, NULL, 'Yelahanka New Town side has late-night pharmacies. Near the gate most close by 10.', now() - interval '6 hours' + interval '0 minutes'),
  (9, 14, 20, 'Thanks, heading there.', now() - interval '5 hours' + interval '7 minutes'),
  (10, 9, NULL, 'Book the auto the night before, early buses are not reliable.', now() - interval '32 hours' + interval '0 minutes'),
  (10, 10, NULL, 'Group with someone and split the auto.', now() - interval '31 hours' + interval '7 minutes'),
  (11, 5, NULL, 'Visit at lunch time and ask to eat one meal before paying advance. That tells you everything.', now() - interval '59 hours' + interval '0 minutes'),
  (11, 7, NULL, 'Also check if they serve dinner after 9 during exam weeks.', now() - interval '58 hours' + interval '7 minutes'),
  (11, 14, 24, 'Smart, will do a lunch visit at all three.', now() - interval '57 hours' + interval '14 minutes'),
  (12, 3, NULL, 'There are a couple of salons on Doddaballapur Road near the bus stop, around ₹100-150.', now() - interval '43 hours' + interval '0 minutes'),
  (13, 9, NULL, 'Ask at the shops near Nagenahalli Gate, one of them does cycle repairs.', now() - interval '79 hours' + interval '0 minutes'),
  (14, 7, NULL, 'There are buses towards Yelahanka from the gate, switch there for the city. The BMTC app shows live timings.', now() - interval '69 hours' + interval '0 minutes'),
  (15, 12, NULL, 'Coming! I do frontend.', now() - interval '9 hours' + interval '0 minutes'),
  (15, 7, NULL, 'Hardware person here, IoT ideas welcome.', now() - interval '8 hours' + interval '7 minutes'),
  (15, 1, 30, 'Perfect mix, see you both.', now() - interval '7 hours' + interval '14 minutes'),
  (16, 11, NULL, 'In.', now() - interval '4 hours' + interval '0 minutes'),
  (17, 15, NULL, 'I''ll come with my neighbours.', now() - interval '21 hours' + interval '0 minutes'),
  (17, 9, NULL, 'Great initiative. Count me in.', now() - interval '20 hours' + interval '7 minutes'),
  (18, 10, NULL, 'Is it open to all branches?', now() - interval '15 hours' + interval '0 minutes'),
  (18, 12, 36, 'Yes, everyone welcome.', now() - interval '14 hours' + interval '7 minutes'),
  (19, 11, NULL, 'I''m in if there''s still a spot.', now() - interval '1 hours' + interval '0 minutes'),
  (19, 3, 38, 'Yes! One more needed.', now() - interval '0 hours' + interval '7 minutes'),
  (20, 12, NULL, 'Interested!', now() - interval '27 hours' + interval '0 minutes'),
  (21, 15, NULL, 'I walk there every morning, you''ll see me around 6:15.', now() - interval '47 hours' + interval '0 minutes'),
  (22, 1, NULL, 'Join karta hoon. SQL session please!', now() - interval '35 hours' + interval '0 minutes'),
  (22, 7, NULL, 'Can we do one on indexing too?', now() - interval '34 hours' + interval '7 minutes'),
  (22, 6, 43, 'Added indexing to session 2.', now() - interval '33 hours' + interval '14 minutes'),
  (23, 9, NULL, 'Did this last month. Carry lights, the road is dark till 6.', now() - interval '54 hours' + interval '0 minutes'),
  (23, 13, 45, 'Noted, thanks.', now() - interval '53 hours' + interval '7 minutes'),
  (24, 3, NULL, 'Same experience. The Village Market one is safer in the evening.', now() - interval '2 hours' + interval '0 minutes'),
  (24, 9, NULL, 'Has anyone raised this with the ward office?', now() - interval '1 hours' + interval '7 minutes'),
  (24, 2, 48, 'Not yet. Will draft a complaint and share here.', now() - interval '0 hours' + interval '14 minutes'),
  (25, 14, NULL, 'Yes, noticed too. Use the main road side.', now() - interval '17 hours' + interval '0 minutes'),
  (26, 5, NULL, 'Thanks for the heads up!', now() - interval '5 hours' + interval '0 minutes'),
  (27, 13, NULL, 'Almost fell this morning. Careful everyone.', now() - interval '11 hours' + interval '0 minutes'),
  (29, 1, NULL, 'Chole bhature there is the best budget meal around.', now() - interval '5 hours' + interval '0 minutes'),
  (29, 2, 53, 'Agreed, and the masala chai.', now() - interval '4 hours' + interval '7 minutes'),
  (29, 11, NULL, 'Vada pav + chai = ₹40 lunch on broke days.', now() - interval '3 hours' + interval '14 minutes'),
  (30, 10, NULL, 'Went for a birthday last month, nice ambience.', now() - interval '25 hours' + interval '0 minutes'),
  (31, 12, NULL, 'Fried momos > steamed, fight me.', now() - interval '11 hours' + interval '0 minutes'),
  (31, 11, 57, 'Steamed with the red chutney though.', now() - interval '10 hours' + interval '7 minutes'),
  (32, 6, NULL, 'Village Market is enough for most things honestly.', now() - interval '3 hours' + interval '0 minutes'),
  (33, 14, NULL, 'Any idea about rent for a 2BHK shared by 3?', now() - interval '49 hours' + interval '0 minutes'),
  (33, 5, 60, 'Varies a lot, ask a few owners and compare. Brokers quote higher.', now() - interval '48 hours' + interval '7 minutes'),
  (34, 1, NULL, 'The mandir lane shop also does spiral binding for reports.', now() - interval '7 hours' + interval '0 minutes'),
  (35, 10, NULL, 'Is the drafter mini or full size?', now() - interval '8 hours' + interval '0 minutes'),
  (35, 1, 63, 'Full size.', now() - interval '7 hours' + interval '7 minutes'),
  (36, 7, NULL, 'Still available?', now() - interval '20 hours' + interval '0 minutes'),
  (37, 12, NULL, 'This is so kind!', now() - interval '29 hours' + interval '0 minutes'),
  (39, 6, NULL, 'I have an extra one, will message you.', now() - interval '14 hours' + interval '0 minutes');

-- COMMENT VOTES
INSERT INTO comment_votes (user_id, comment_id, value) VALUES
  (2,1,1),(9,1,1),(5,1,1),(4,2,1),(12,2,1),(2,2,1),(1,2,1),(2,3,1),(7,3,1),(5,3,1),(8,3,1),(11,3,1),(6,3,-1),(3,4,1),(9,4,1),(12,4,1),(4,4,1),(15,4,1),(5,5,1),(9,6,1),(15,6,1),(5,6,1),(12,6,1),(10,6,1),(6,7,1),(2,7,1),(5,7,1),(7,7,1),(3,7,1),(9,8,1),(3,9,1),(3,10,1),(5,10,1),(9,10,1),(10,10,1),(12,11,1),(8,12,1),(4,12,1),(13,12,-1),(15,12,1),(7,13,-1),(8,13,1),(12,13,1),(8,14,1),(3,14,1),(7,14,1),(14,14,1),(14,15,1),(9,15,1),(2,15,1),(1,15,1),(11,15,1),(15,15,1),(9,16,1),(11,16,1),(12,16,1),(8,16,1),(3,16,1),(4,16,-1),(4,17,1),(5,17,1),(8,18,1),(6,18,1),(15,20,-1),(11,20,1),(2,21,1),(15,21,1),(11,22,1),(12,23,1),(3,24,1),(13,24,1),(14,24,1),(15,24,1),(7,24,1),(1,24,1),(5,25,1),(2,26,1),(7,26,1),(1,26,1),(8,26,1),(4,26,1),(6,27,1),(1,27,1),(2,27,1),(5,27,-1),(2,28,1),(11,28,1),(6,28,1),(9,29,1),(14,29,1),(1,29,1),(7,31,1),(11,31,1),(10,31,1),(3,32,1),(9,33,1),(8,33,1),(1,33,1),(15,33,1),(4,33,1),(2,34,1),(3,34,1),(14,34,1),(4,34,1),(9,35,1),(8,35,1),(7,36,-1),(8,36,1),(13,37,1),(7,37,1),(12,37,1),(3,37,1),(8,37,1),(1,38,1),(13,38,1),(15,38,1),(4,38,1),(12,38,-1),(8,39,1),(4,40,1),(2,40,1),(12,40,1),(5,40,1),(11,40,1),(15,41,1),(9,41,1),(13,41,1),(8,41,1),(12,41,1),(7,41,1),(7,42,1),(8,42,1),(9,42,1),(4,42,-1),(14,42,1),(4,43,1),(5,43,1),(11,43,1),(10,43,1),(6,43,1),(8,44,1),(5,44,1),(14,44,-1),(13,44,1),(4,44,1),(5,45,1),(5,46,-1),(3,48,1),(2,49,-1),(4,49,1),(10,50,1),(8,50,1),(5,50,1),(1,50,-1),(4,50,1),(14,51,1),(10,51,1),(5,51,1),(8,51,1),(2,51,1),(7,52,1),(11,52,1),(8,52,1),(2,52,-1),(3,53,1),(5,53,-1),(8,53,1),(12,53,1),(3,54,1),(5,54,1),(9,54,1),(1,54,-1),(13,54,1),(14,55,1),(3,55,1),(8,55,1),(12,55,1),(5,55,1),(15,56,1),(6,56,1),(4,56,1),(11,57,1),(3,57,1),(2,57,-1),(8,57,1),(5,57,1),(6,57,1),(11,58,1),(12,58,1),(2,59,1),(5,60,1),(11,60,1),(7,60,1),(12,60,1),(2,61,1),(4,61,1),(7,61,1),(11,62,1),(13,62,1),(6,63,1),(12,63,1),(9,64,1),(6,64,1),(15,64,1),(13,64,1),(5,64,1),(3,64,1),(9,65,1),(6,65,1),(2,65,1),(7,65,1),(1,65,1),(5,65,1),(8,66,-1),(2,66,1),(4,67,-1),(11,67,1),(14,67,1),(10,67,1),(1,67,1);

-- COMMUNITY MEMBERS
INSERT INTO community_members (user_id, community) VALUES (1,'campus'),(1,'collab'),(1,'discussion'),(1,'event'),(2,'issue'),(2,'campus'),(2,'recommendation'),(3,'marketplace'),(3,'campus'),(3,'issue'),(3,'discussion'),(4,'marketplace'),(4,'campus'),(4,'recommendation'),(4,'event'),(5,'discussion'),(5,'recommendation'),(5,'marketplace'),(6,'discussion'),(6,'event'),(6,'campus'),(7,'discussion'),(7,'campus'),(7,'event'),(7,'marketplace'),(8,'recommendation'),(8,'collab'),(8,'issue'),(9,'recommendation'),(9,'discussion'),(10,'collab'),(10,'event'),(10,'issue'),(10,'discussion'),(10,'campus'),(11,'issue'),(11,'discussion'),(11,'marketplace'),(12,'collab'),(12,'recommendation'),(12,'discussion'),(12,'issue'),(13,'marketplace'),(13,'collab'),(13,'recommendation'),(13,'discussion'),(13,'campus'),(14,'discussion'),(14,'marketplace'),(14,'event'),(14,'campus'),(14,'recommendation'),(15,'event'),(15,'issue'),(15,'recommendation');

-- SAVED PLACES
INSERT INTO saved_places (user_id, place_id) VALUES (1,13),(1,7),(2,12),(6,11),(5,15),(3,10),(5,23),(14,20),(11,9);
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
