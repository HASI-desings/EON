-- ════════════════════════════════════════════════════════════════════
-- EON · 5 · Reference data (no accounts, no restaurants, no orders)
-- Zones + areas for Narowal, Shakargarh and Zafarwal, the Food Finder taxonomy,
-- default fees (platform fee Rs 20) and app settings. Safe to run more than once.
-- ════════════════════════════════════════════════════════════════════
insert into app_settings (key, value) values ('app_env', '"production"'), ('support_whatsapp', '"+923141481275"'), ('referral_bonus', '100'), ('faq', '[{"q": "Which areas do you deliver to?", "a": "Narowal, Shakargarh and Zafarwal. Each restaurant delivers within its own radius."}, {"q": "How do I pay?", "a": "Cash on Delivery. JazzCash and Easypaisa are coming soon."}, {"q": "Can I cancel my order?", "a": "Yes, until the restaurant accepts it. After that, contact the restaurant via chat."}, {"q": "Who delivers my food?", "a": "The restaurant''s own rider. You can track them live once they pick up your order."}, {"q": "Something went wrong with my order", "a": "Open the order and tap ''Report an issue''. Our team replies within a few hours."}]') on conflict (key) do update set value = excluded.value;
insert into fee_settings (id, platform_fee) values (1, 20) on conflict (id) do nothing;
insert into zones (id,name,name_ur,area) values ('47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Narowal','نارووال',st_geogfromtext('SRID=4326;POLYGON((74.828 32.0564,74.918 32.0564,74.918 32.1464,74.828 32.1464,74.828 32.0564))'));
insert into areas (id,zone_id,name,name_ur,center,sort) values ('3ca4acdb-bddf-5798-95e1-a683d3bce996','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Circular Road','سرکلر روڈ',st_setsrid(st_makepoint(74.876,32.104),4326)::geography,0);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('fcbcd428-986b-571b-9607-953ee0cc3e99','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Railway Road','ریلوے روڈ',st_setsrid(st_makepoint(74.879,32.0985),4326)::geography,1);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('2ce247ca-13ae-5af0-aae1-69b6269c0a3d','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Model Town','ماڈل ٹاؤن',st_setsrid(st_makepoint(74.864,32.109),4326)::geography,2);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('eed034f9-fa23-53a3-84cd-a4ae781f4a8b','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Civil Lines','سول لائنز',st_setsrid(st_makepoint(74.881,32.1065),4326)::geography,3);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('25952d79-b684-59bc-93e7-dd99bddafc2c','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Kachehri Chowk','کچہری چوک',st_setsrid(st_makepoint(74.8705,32.101),4326)::geography,4);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('a443464e-c869-5a54-9573-1faf23071afd','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Sadar Bazaar','صدر بازار',st_setsrid(st_makepoint(74.8745,32.0995),4326)::geography,5);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('8950a3ae-617c-5da8-af42-827754eb2c42','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Muhammadi Colony','محمدی کالونی',st_setsrid(st_makepoint(74.868,32.095),4326)::geography,6);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('16e1186b-73f2-5a5e-aa72-e1224f5ff6b3','47c00dbe-4e7d-5095-9d3f-a2c2a04cf758','Zafarwal Road','ظفروال روڈ',st_setsrid(st_makepoint(74.878,32.112),4326)::geography,7);
insert into zones (id,name,name_ur,area) values ('3a194bbb-9a3f-59c7-8580-03f96421a5a8','Shakargarh','شکرگڑھ',st_geogfromtext('SRID=4326;POLYGON((75.1133 32.2178,75.2033 32.2178,75.2033 32.3078,75.1133 32.3078,75.1133 32.2178))'));
insert into areas (id,zone_id,name,name_ur,center,sort) values ('479af2a4-c543-5707-bb17-060d193d33e0','3a194bbb-9a3f-59c7-8580-03f96421a5a8','Main Bazaar','مین بازار',st_setsrid(st_makepoint(75.159,32.263),4326)::geography,0);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('f8057f8f-e095-56b1-94fc-c519877a5fae','3a194bbb-9a3f-59c7-8580-03f96421a5a8','Noor Kot Road','نور کوٹ روڈ',st_setsrid(st_makepoint(75.152,32.258),4326)::geography,1);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('8f10a088-8bb0-5b83-80ec-d5d93df57e6e','3a194bbb-9a3f-59c7-8580-03f96421a5a8','Darman Road','درمان روڈ',st_setsrid(st_makepoint(75.164,32.269),4326)::geography,2);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('24bfe221-0a1e-516e-83f6-913e030cf792','3a194bbb-9a3f-59c7-8580-03f96421a5a8','Railway Station','ریلوے اسٹیشن',st_setsrid(st_makepoint(75.165,32.26),4326)::geography,3);
insert into zones (id,name,name_ur,area) values ('19f0aa28-2546-5f4a-b9a3-fefa4c2a835a','Zafarwal','ظفروال',st_geogfromtext('SRID=4326;POLYGON((74.8544 32.2997,74.9444 32.2997,74.9444 32.389700000000005,74.8544 32.389700000000005,74.8544 32.2997))'));
insert into areas (id,zone_id,name,name_ur,center,sort) values ('54f5f80e-8159-5eb7-bafc-616f27d2a6e9','19f0aa28-2546-5f4a-b9a3-fefa4c2a835a','Main Bazaar','مین بازار',st_setsrid(st_makepoint(74.9,32.345),4326)::geography,0);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('6110437d-a0bf-5ef3-8154-f96c8ae066a9','19f0aa28-2546-5f4a-b9a3-fefa4c2a835a','Daska Road','ڈسکہ روڈ',st_setsrid(st_makepoint(74.893,32.34),4326)::geography,1);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('55487adc-03ea-5101-b499-0dc6c30e689d','19f0aa28-2546-5f4a-b9a3-fefa4c2a835a','Qila Ahmadabad Road','قلعہ احمد آباد روڈ',st_setsrid(st_makepoint(74.906,32.35),4326)::geography,2);
insert into areas (id,zone_id,name,name_ur,center,sort) values ('cdb3de74-cc51-5461-9f8f-bcf58561f30b','19f0aa28-2546-5f4a-b9a3-fefa4c2a835a','Islampura','اسلام پورہ',st_setsrid(st_makepoint(74.895,32.347),4326)::geography,3);
insert into dish_groups (id,name_en,name_ur,icon,sort) values ('fast_food','Fast Food','فاسٹ فوڈ','burger','1');
insert into dish_groups (id,name_en,name_ur,icon,sort) values ('desi','Desi','دیسی','flame','2');
insert into dish_groups (id,name_en,name_ur,icon,sort) values ('dessert','Dessert','میٹھا','ice-cream','3');
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('d51660f4-2a83-50a3-a1f3-4160ba76c1cd','fast_food','burger','Burger','برگر','sandwich',0);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('007a947c-4435-5e23-af1d-b7e769caff0c','fast_food','beef-burger','Beef Burger','بیف برگر','beef',1);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('37d58d18-48b3-5d88-921a-8121a536bb45','fast_food','zinger','Zinger','زنگر','drumstick',2);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('0524f76c-df88-5994-8a79-4a8a34ee08b7','fast_food','pizza','Pizza','پیزا','pizza',3);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('dac8526b-6022-53f7-ad9c-88e89a54bbff','fast_food','shawarma','Shawarma','شوارما','croissant',4);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('27abdf79-faa5-5999-82ca-e03826a905e1','fast_food','wraps','Wraps','ریپس','scroll',5);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('cf4faeea-f160-594f-9711-7785ebfc2a1c','fast_food','tortilla','Tortilla','ٹارٹیلا','wheat',6);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('5fc35e20-89c7-57aa-a66f-8a06e5f467e2','fast_food','sandwich','Sandwich','سینڈوچ','sandwich',7);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('0445112c-d5e2-550b-807b-e80936a57911','fast_food','fries','Fries','فرائز','flame',8);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('d74800f9-03b5-55bf-ae53-1ce5c3afb366','fast_food','nuggets','Nuggets','نگٹس','drumstick',9);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('da8f7cf4-9bf0-54a9-bc2d-feb3fc9081c2','fast_food','broast','Broast','بروسٹ','drumstick',10);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('0f328ffb-6093-5ab9-95d8-fcb859c3f81e','desi','karahi','Karahi','کڑاہی','cooking-pot',0);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('0a22c062-3eae-52ea-a724-9975660f5cef','desi','biryani','Biryani','بریانی','soup',1);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('56cb77e3-8e03-56c9-9c56-926b02e26e8c','desi','pulao','Pulao','پلاؤ','soup',2);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('1fe27163-6ba9-5758-a18b-d9ad12efe0a7','desi','handi','Handi','ہانڈی','cooking-pot',3);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('692a2485-a762-5c2a-a8cb-0415fc7750b4','desi','bbq-tikka','BBQ / Tikka','بار بی کیو / تکہ','flame',4);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('aade2dcd-842d-5d65-8754-d82088757877','desi','nihari','Nihari','نہاری','soup',5);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('6b1f4868-69be-554a-a797-698b96c23b96','desi','haleem','Haleem','حلیم','soup',6);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('940a56e1-5362-5b50-89eb-f63d8a3c5219','desi','daal','Daal','دال','bean',7);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('058d751e-27ec-5e70-a873-aeb64cf8a2ad','desi','sabzi','Sabzi','سبزی','salad',8);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('bab3fd15-111a-50c3-b21f-883c0da18101','desi','naan-roti','Naan / Roti','نان / روٹی','wheat',9);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('b14bc46b-e91d-51cc-9c79-31106a03d631','desi','paratha','Paratha','پراٹھا','wheat',10);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('9b770dd0-a1b5-590e-9bb3-5e294d3e241e','dessert','ice-cream','Ice Cream','آئس کریم','ice-cream-cone',0);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('98eee879-04dd-59eb-b426-034fe88064b7','dessert','cookies','Cookies','کوکیز','cookie',1);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('5151e1b2-1971-5583-abb0-0c7e47c9b964','dessert','mithai','Mithai','مٹھائی','candy',2);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('721a63ba-3ed1-5fb8-99a1-44c3d3490dbf','dessert','cake','Cake','کیک','cake',3);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('95509258-02b4-533d-93a7-df043965bb6c','dessert','brownie','Brownie','براؤنی','cake-slice',4);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('34de192c-6859-5cf1-b027-aeca305735e2','dessert','kheer','Kheer','کھیر','dessert',5);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('d8058e36-2b6c-5bde-b258-9719eaa58b4c','dessert','gulab-jamun','Gulab Jamun','گلاب جامن','circle-dot',6);
insert into dish_types (id,group_id,slug,name_en,name_ur,icon,sort) values ('98b83fed-d5da-5dce-ab19-83677f86cab6','dessert','shakes','Shakes','شیکس','cup-soda',7);
