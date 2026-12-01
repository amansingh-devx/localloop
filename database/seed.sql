-- LocalLoop demo data around BMSIT&M, Avalahalli (Bengaluru)
-- Run AFTER schema.sql:  psql localloop -f database/seed.sql
-- All demo accounts use the password:  password123
--   Explorer:        aman@localloop.dev
--   Business owner:  owner@localloop.dev   (owns The Chai & Code Cafe)
-- Businesses other than public landmarks are fictional demo listings.

TRUNCATE place_interactions, saved_places, votes, comments, posts, events,
         offers, places, users RESTART IDENTITY CASCADE;

-- USERS
INSERT INTO users (name, email, password_hash, role, interests) VALUES
  ('Aman Kumar Singh', 'aman@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'explorer', '{"cafe","sports","study"}'),
  ('Priya Nair', 'priya@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'explorer', '{"outdoors","food"}'),
  ('Rahul Verma', 'rahul@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'explorer', '{"sports"}'),
  ('Chai & Code (Owner)', 'owner@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'business', '{}'),
  ('SmashZone (Owner)', 'smashzone@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'business', '{}'),
  ('Sneha Rao', 'sneha@localloop.dev', 'pbkdf2_sha256$260000$8e61158d60917bb149bc404ecc0bebca$6f6178cf732137b2d088d6bd70bd9cc73402106ac4b5a21665d1626227ab6ace', 'explorer', '{"study","cafe"}');

-- PLACES (location = ST_MakePoint(longitude, latitude))
INSERT INTO places (owner_id, name, category, description, address, location, avg_price, tags, phone, opening_hours, image_url) VALUES
  (4, 'The Chai & Code Cafe', 'cafe', 'Laptop-friendly cafe opposite the BMSIT main gate. Kulhad chai, filter coffee, Maggi and quick bites. Charging points at every table and a calm corner for studying.', 'Opp. BMSIT Main Gate, Avalahalli', ST_SetSRID(ST_MakePoint(77.569169, 13.134947), 4326)::geography, 120, '{"wifi","student-discount","charging","quiet","late-night"}', '+91 98450 11111', '8:00 AM - 11:30 PM', 'https://lh3.googleusercontent.com/aida-public/AB6AXuAf2AIoRNrh7266CQXcOunxK7Ru5gltnw0P2JJWGtYfysz3x8M_8KqpMijcwZyhf-qXHCtsEpQAMFdlGfWnXPaGcoBC7GSd1LRtdIdJUorn8roPVrtHttzmYToCFsvSDHkNcFUItwZ1zoRLF_lVwZXjgLt2-6h4d05sLm9NTypZGYToIlnHNvszM2Baa4s2cZ1T4biW4WPxfMAc0cQY_l9C1fOQPsh2H1Xb70oWicZfqiaW8z5A-rHIYw'),
  (5, 'SmashZone Badminton Arena', 'sports', 'Four synthetic wooden badminton courts with evening slots. Non-marking shoes and rackets on rent. Book a court or find a partner.', 'Avalahalli Main Road', ST_SetSRID(ST_MakePoint(77.575626, 13.130905), 4326)::geography, 250, '{"badminton","courts","racket-rental","evening-slots"}', '+91 98450 22222', '6:00 AM - 11:00 PM', NULL),
  (NULL, 'Avalahalli Lake Walking Trail', 'outdoors', 'Peaceful lake with a paved walking and running trail, bird watching spots and benches. Popular for evening walks, sunsets and photography.', 'Near Singanayakanahalli Road', ST_SetSRID(ST_MakePoint(77.56142, 13.141685), 4326)::geography, NULL, '{"walking","birds","sunset","free","photography"}', NULL, '5:30 AM - 6:30 PM', 'https://lh3.googleusercontent.com/aida-public/AB6AXuDgRRwC562psGgVW6S3ngQSqfsILPKlwLRrygjLEEZXKY6iBDH5gk_3n-mUgtMH1-GTt6dOKi-HqYvor5IAUDN-Zlf7aF105H_4FxmqveN6zncWt_5srX0FK5rXd47tyHzIGVszwwwZnObJlbLnGVLpXmehIWkhXFGTgMJEg3zo5U714_0ieQMh205Lndq_me1Iqc8ODq4ufMc4KGGgJDQMRfalsVxtD1Jll-UiaWBrKAdUF4qKHtcr2Q'),
  (NULL, 'RMZ Galleria Mall', 'shopping', 'Shopping mall in Yelahanka New Town with a multiplex, food court, supermarket and stationery stores.', 'Yelahanka New Town', ST_SetSRID(ST_MakePoint(77.5963, 13.1007), 4326)::geography, 300, '{"mall","movies","food-court","groceries"}', NULL, '10:00 AM - 10:00 PM', NULL),
  (NULL, 'Quiet Corner Study Library', 'study', 'Silent, air-conditioned reading room with day passes for students. Fast Wi-Fi, power sockets at every desk and lockers.', '2nd Cross, Avalahalli', ST_SetSRID(ST_MakePoint(77.566494, 13.128659), 4326)::geography, 50, '{"quiet","wifi","ac","charging","day-pass"}', '+91 98450 33333', '7:00 AM - 11:00 PM', NULL),
  (NULL, 'Annapoorna Meals', 'food', 'Homestyle South Indian thali and North Indian meals at student-friendly prices. Unlimited rice and sambar at lunch.', 'Doddaballapur Road, near bus stop', ST_SetSRID(ST_MakePoint(77.567693, 13.136115), 4326)::geography, 90, '{"veg","thali","budget","lunch"}', '+91 98450 44444', '11:30 AM - 3:30 PM, 7:00 PM - 10:30 PM', NULL),
  (NULL, 'Midnight Maggi Point', 'food', 'Late-night snack stall famous for cheese Maggi, bread omelette and masala chai. The go-to spot during exam season.', 'Back gate lane, Avalahalli', ST_SetSRID(ST_MakePoint(77.57046, 13.131624), 4326)::geography, 60, '{"late-night","budget","snacks","chai"}', NULL, '6:00 PM - 2:00 AM', NULL),
  (NULL, 'Brew Lab Coffee Roasters', 'cafe', 'Specialty coffee bar with pour-overs and cold brew. Quiet music and big tables make it great for focused work sessions.', 'Yelahanka Old Town', ST_SetSRID(ST_MakePoint(77.574335, 13.118329), 4326)::geography, 220, '{"specialty-coffee","quiet","wifi","work-friendly"}', '+91 98450 55555', '9:00 AM - 10:00 PM', NULL),
  (NULL, 'Campus Xerox & Stationery', 'services', 'Printing, photocopies, spiral binding, lab records and stationery. Prints from WhatsApp or email in minutes.', 'Next to BMSIT Main Gate', ST_SetSRID(ST_MakePoint(77.568247, 13.134588), 4326)::geography, 20, '{"printing","binding","stationery"}', '+91 98450 66666', '8:00 AM - 9:00 PM', NULL),
  (NULL, 'FitZone Gym', 'sports', 'Gym with free weights, cardio machines and a student monthly plan. Trainers available in the evening.', 'Avalahalli Main Road', ST_SetSRID(ST_MakePoint(77.578024, 13.137193), 4326)::geography, 100, '{"gym","fitness","student-plan"}', '+91 98450 77777', '5:30 AM - 10:30 PM', NULL),
  (NULL, 'Green Basket Mart', 'shopping', 'Neighbourhood supermarket for groceries, snacks, toiletries and daily needs. Home delivery within 2 km.', 'Avalahalli Cross', ST_SetSRID(ST_MakePoint(77.571567, 13.137642), 4326)::geography, 150, '{"groceries","daily-needs","delivery"}', '+91 98450 88888', '7:00 AM - 10:00 PM', NULL),
  (NULL, 'Turf 7 Football Arena', 'sports', 'Floodlit 7-a-side football turf. Book by the hour for night games with your friends.', 'Kogilu Road', ST_SetSRID(ST_MakePoint(77.582637, 13.120125), 4326)::geography, 150, '{"football","turf","floodlights","night"}', '+91 98450 99999', '6:00 AM - 12:00 AM', NULL),
  (NULL, 'Laptop Doctor Repairs', 'services', 'Laptop and phone repairs, screen and battery replacement, OS installs. Student discount on service charges.', 'Yelahanka New Town', ST_SetSRID(ST_MakePoint(77.584481, 13.110244), 4326)::geography, 500, '{"repair","laptop","phone","student-discount"}', '+91 98451 00000', '10:00 AM - 8:00 PM', NULL),
  (NULL, 'Rooftop Bites', 'food', 'Rooftop restaurant with pizzas, burgers and mocktails. Good for birthdays and group hangouts.', 'Yelahanka New Town', ST_SetSRID(ST_MakePoint(77.589094, 13.105752), 4326)::geography, 300, '{"rooftop","group-hangout","pizza","birthday"}', NULL, '12:00 PM - 11:00 PM', NULL),
  (NULL, 'Nandi Hills Sunrise Point', 'outdoors', 'Hill station about an hour away. Famous for sunrise views above the clouds, cycling routes and weekend trips.', 'Nandi Hills, Chikkaballapur', ST_SetSRID(ST_MakePoint(77.6835, 13.3702), 4326)::geography, NULL, '{"sunrise","trek","weekend-trip","cycling"}', NULL, '6:00 AM - 6:00 PM', NULL);

-- OFFERS (only on fictional demo businesses)
INSERT INTO offers (place_id, title, description, valid_until) VALUES
  (1, '15% off with BMSIT ID', 'Show your college ID card at the counter. Valid on all drinks and snacks.', CURRENT_DATE + 60),
  (1, 'Exam Fuel Combo - Rs 99', 'Kulhad chai + cheese Maggi + cookie during exam weeks.', CURRENT_DATE + 20),
  (2, 'Early bird court - Rs 150/hr', 'Weekday slots from 6 to 8 AM at a flat Rs 150 per hour.', CURRENT_DATE + 45),
  (8, 'Monday buy 1 get 1', 'Buy any cold brew on Monday and get the second one free.', CURRENT_DATE + 30),
  (9, 'Lab record printing Re 1/page', 'Black and white prints for lab records at Re 1 per page.', CURRENT_DATE + 90),
  (10, 'Student monthly plan Rs 999', 'Full gym access for one month with a valid student ID.', CURRENT_DATE + 30);

-- EVENTS (dates are relative to the day you load the data)
INSERT INTO events (organizer_id, place_id, title, description, starts_at, ends_at, location) VALUES
  (4, 1, 'HackAvalahalli kickoff meetup', 'Find teammates for the 24-hour college hackathon. Free chai for the first 30 people.', date_trunc('day', now()) + interval '2 days 17 hours', date_trunc('day', now()) + interval '2 days 19 hours', (SELECT location FROM places WHERE id = 1)),
  (5, 2, 'Weekend doubles tournament', 'Open badminton doubles tournament. Rs 200 per team, prizes for the top 3.', date_trunc('day', now()) + interval '5 days 8 hours', date_trunc('day', now()) + interval '5 days 13 hours', (SELECT location FROM places WHERE id = 2)),
  (2, 3, 'Saturday lake clean-up drive', 'Bring gloves and a water bottle. Bags provided. Breakfast after the drive.', date_trunc('day', now()) + interval '4 days 7 hours', date_trunc('day', now()) + interval '4 days 9 hours', (SELECT location FROM places WHERE id = 3)),
  (6, 5, 'Silent study marathon', 'Six hours of focused group study before end-sems. Breaks every 90 minutes.', date_trunc('day', now()) + interval '1 day 9 hours', date_trunc('day', now()) + interval '1 day 15 hours', (SELECT location FROM places WHERE id = 5)),
  (3, 12, 'Night football 7-a-side', 'Need 4 more players for a friendly match. Split the turf fee.', date_trunc('day', now()) + interval '3 days 20 hours', date_trunc('day', now()) + interval '3 days 22 hours', (SELECT location FROM places WHERE id = 12));

-- POSTS (community feed)
INSERT INTO posts (author_id, place_id, title, body, category, location, created_at) VALUES
  (1, 1, 'Best place to study near campus after 9 PM?', 'Library closes early during exams. Chai & Code stays open till 11:30 and has plugs at every table. Any other suggestions?', 'discussion', (SELECT location FROM places WHERE id = 1), now() - interval '3 hours'),
  (3, 2, 'Anyone up for badminton at SmashZone today 6 PM?', 'Have one court booked for doubles. Need 2 more players, intermediate level. Rackets available.', 'collab', (SELECT location FROM places WHERE id = 2), now() - interval '5 hours'),
  (2, 3, 'Streetlight near the lake trail entrance is not working', 'It has been dark near the trail gate for a week. Not safe for evening walkers. Reported to BBMP helpline, please add your voice.', 'issue', (SELECT location FROM places WHERE id = 3), now() - interval '1 day'),
  (6, 5, 'Quiet Corner library is underrated', 'AC, silent, Rs 50 a day and super fast Wi-Fi. Perfect for end-sem prep.', 'recommendation', (SELECT location FROM places WHERE id = 5), now() - interval '2 days'),
  (1, NULL, 'Selling: Engineering Graphics drafter + sheets', 'Used for one semester, good condition. Rs 300. DM or comment.', 'marketplace', ST_SetSRID(ST_MakePoint(77.5690, 13.1340), 4326)::geography, now() - interval '6 hours'),
  (4, 1, 'HackAvalahalli kickoff at Chai & Code this week', 'Join us to form teams for the hackathon. First 30 people get free chai.', 'event', (SELECT location FROM places WHERE id = 1), now() - interval '10 hours'),
  (3, 7, 'Midnight Maggi Point is back open', 'They were shut for renovation last week. Cheese Maggi is still Rs 60.', 'discussion', (SELECT location FROM places WHERE id = 7), now() - interval '20 hours'),
  (2, NULL, 'Water supply cut in Avalahalli 2nd cross tomorrow?', 'Got a message about maintenance work from 10 AM to 4 PM. Can anyone confirm?', 'issue', ST_SetSRID(ST_MakePoint(77.5665, 13.1310), 4326)::geography, now() - interval '2 hours');

-- VOTES (+1 / -1, one per user per post)
INSERT INTO votes (user_id, post_id, value) VALUES
  (2,1,1),(3,1,1),(6,1,1),(4,1,1),
  (1,2,1),(6,2,1),
  (1,3,1),(3,3,1),(4,3,1),(5,3,1),(6,3,1),
  (1,4,1),(2,4,1),(3,4,1),
  (6,5,1),(3,5,-1),
  (1,6,1),(2,6,1),(3,6,1),(6,6,1),(5,6,1),
  (1,7,1),(6,7,1),
  (1,8,1);

-- COMMENTS (parent_id makes a reply to another comment)
INSERT INTO comments (post_id, author_id, parent_id, body) VALUES
  (1, 6, NULL, 'Quiet Corner library on 2nd cross is open till 11 PM too.'),
  (1, 1, 1,    'Thanks! Did not know about that one.'),
  (2, 1, NULL, 'I am in. Intermediate level, see you at 6.'),
  (3, 3, NULL, 'Same problem on the north side of the trail.'),
  (3, 2, 4,    'Will add it to the complaint, thanks.'),
  (6, 1, NULL, 'Count me in for the hackathon!'),
  (8, 6, NULL, 'Yes, the BWSSB notice was in the WhatsApp group.');

-- SAVED PLACES
INSERT INTO saved_places (user_id, place_id) VALUES (1,1),(1,5),(2,3),(6,5),(6,8),(3,2),(3,12);

-- PLACE INTERACTIONS (14 days of demo analytics so the owner dashboard has data)
INSERT INTO place_interactions (place_id, user_id, action, created_at)
SELECT p.place_id, NULL, p.action, now() - (random() * interval '14 days')
FROM (VALUES (1,'view',260),(1,'save',38),(1,'directions',64),(1,'call',12),(1,'offer_claim',27),
             (2,'view',140),(2,'save',15),(2,'directions',41),(2,'call',9),(2,'offer_claim',8),
             (3,'view',120),(5,'view',90),(7,'view',75),(8,'view',60),(9,'view',55),(6,'view',50),
             (12,'view',45),(4,'view',40),(10,'view',30),(11,'view',25),(13,'view',20),(14,'view',18),(15,'view',15))
     AS p(place_id, action, n),
     LATERAL generate_series(1, p.n);
