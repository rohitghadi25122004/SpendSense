## Supabase DB Backup (schema + data)

Generated on: 2026-03-16

Notes:
- This file contains **live data** exported from your Supabase projects. Treat it as sensitive.
- Export format is intended to be **human readable** and also easy to re-import manually (JSON per table).
- “Schema” here is the **table structure snapshot** (columns/PK/FK/RLS) plus **index definitions**.

---

## Project: `expense_tracker` (ref: `pagsoeoyoqzwesdovmqf`)

### Schema snapshot (public)

#### Table: `public.profiles`
- **RLS**: enabled
- **Primary key**: `id`
- **Columns**
  - `id` uuid default `extensions.uuid_generate_v4()`
  - `device_id` text UNIQUE
  - `full_name` text NULL
  - `avatar_url` text NULL
  - `currency` text NULL default `'INR'::text`
  - `created_at` timestamptz NULL default `now()`
  - `profession` text NULL

#### Table: `public.categories`
- **RLS**: enabled
- **Primary key**: `id`
- **Columns**
  - `id` uuid default `extensions.uuid_generate_v4()`
  - `name` text UNIQUE
  - `icon` text NULL
  - `color_hex` text NULL
  - `created_at` timestamptz NULL default `now()`

#### Table: `public.expenses`
- **RLS**: enabled
- **Primary key**: `id`
- **Foreign keys**
  - `expenses.profile_id` → `profiles.id` (`expenses_profile_id_fkey`)
  - `expenses.category_id` → `categories.id` (`expenses_category_id_fkey`)
- **Columns**
  - `id` uuid default `extensions.uuid_generate_v4()`
  - `profile_id` uuid NULL
  - `amount` numeric
  - `merchant` text NULL
  - `category_id` uuid NULL
  - `date` timestamptz NULL default `now()`
  - `is_manual` boolean NULL default `false`
  - `raw_sms_text` text NULL
  - `created_at` timestamptz NULL default `now()`
  - `device_id` text NULL

### Indexes (public)

```json
[{"indexdef":"CREATE UNIQUE INDEX categories_name_key ON public.categories USING btree (name)","indexname":"categories_name_key","tablename":"categories","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX categories_pkey ON public.categories USING btree (id)","indexname":"categories_pkey","tablename":"categories","schemaname":"public"},{"indexdef":"CREATE INDEX expenses_category_id_idx ON public.expenses USING btree (category_id)","indexname":"expenses_category_id_idx","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE INDEX expenses_date_idx ON public.expenses USING btree (date DESC)","indexname":"expenses_date_idx","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX expenses_pkey ON public.expenses USING btree (id)","indexname":"expenses_pkey","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE INDEX expenses_profile_date_idx ON public.expenses USING btree (profile_id, date DESC)","indexname":"expenses_profile_date_idx","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE INDEX expenses_profile_device_date_idx ON public.expenses USING btree (profile_id, device_id, date DESC)","indexname":"expenses_profile_device_date_idx","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE INDEX idx_expenses_raw_sms_text ON public.expenses USING btree (raw_sms_text)","indexname":"idx_expenses_raw_sms_text","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX unique_sms_per_profile ON public.expenses USING btree (profile_id, raw_sms_text)","indexname":"unique_sms_per_profile","tablename":"expenses","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX profiles_device_id_key ON public.profiles USING btree (device_id)","indexname":"profiles_device_id_key","tablename":"profiles","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX profiles_pkey ON public.profiles USING btree (id)","indexname":"profiles_pkey","tablename":"profiles","schemaname":"public"}]
```

### Data export (public)

#### `public.profiles` rows

```json
[{"id":"a47dc8bc-7b6c-46e3-b6ba-782baef09cd3","currency":"INR","device_id":"9a054a56eb05c6d251f7c4de33934a4320dfed73777c320ab807d4812d3bc5cc","full_name":"R","avatar_url":null,"created_at":"2026-03-16T12:17:17.419346+00:00","profession":"D"},{"id":"32c36383-0e76-49e8-bc3a-4c824044f144","currency":"INR","device_id":"a108f30d2a11cdce302c15f14013d7bab2d93fdddd3de4ea482d2c7ed75d8fbb","full_name":"R","avatar_url":null,"created_at":"2026-03-16T12:19:09.530435+00:00","profession":"D"},{"id":"eedbfdc7-c68a-42d3-9155-84b634b93459","currency":"INR","device_id":"310cb5093ad18f84a59c47f70ba43134fcc7483f663d2cf9461eee8f413e972e","full_name":"R","avatar_url":null,"created_at":"2026-03-16T12:19:25.103088+00:00","profession":"H"},{"id":"b6fdbc04-050a-4a88-b0e0-8d9612a23331","currency":"INR","device_id":"afb39bee4fdbb769a20210b4311baa85d6ca1809a69e8270fece4ed798eceecc","full_name":"R","avatar_url":null,"created_at":"2026-03-16T12:41:15.624549+00:00","profession":"D"}]
```

#### `public.categories` rows

```json
[{"id":"ba541d72-7cad-4bdc-af41-6887deaeff13","icon":"coffee","name":"Food","color_hex":"#f59e0b","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"9600dcd3-08b4-43b1-acc9-5c65b282b56c","icon":"shopping-cart","name":"Shopping","color_hex":"#3b82f6","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"cd934c53-5b06-4a14-8837-ad215d97ed07","icon":"car","name":"Transport","color_hex":"#10b981","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"29a43832-2214-4e31-82a4-35d23e849324","icon":"home","name":"Housing","color_hex":"#6366f1","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"e48e2c91-e1b5-4f00-8e93-f6c9cf8cffda","icon":"wallet","name":"Essentials","color_hex":"#8b5cf6","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"0744ca28-3349-4d1e-a2e7-8003fc1e6b81","icon":"credit-card","name":"Bills","color_hex":"#ef4444","created_at":"2026-03-14T08:54:38.534032+00:00"},{"id":"074c8303-75a4-459b-b2d8-a90c55b322d9","icon":"box","name":"General","color_hex":"#94a3b8","created_at":"2026-03-16T06:25:48.591615+00:00"}]
```

#### `public.expenses` rows

```json
[]
```

---

## Project: `qr-ordering-system` (Supabase project: `cafe_qr_system`, ref: `dncyxqcxmmwzfujbpjtq`)

### Schema snapshot (public)

#### Table: `public.Table`
- **RLS**: disabled
- **Primary key**: `id`
- **Columns**
  - `id` int4 default `nextval('"Table_id_seq"'::regclass)`
  - `tableNumber` int4
  - `qrCodeUrl` text
  - `isActive` bool default `true`

#### Table: `public.TableSession`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `TableSession.tableId` → `Table.id` (`TableSession_tableId_fkey`)
- **Columns**
  - `id` text
  - `tableId` int4
  - `updatedAt` timestamp
  - `status` text default `'active'::text`
  - `createdAt` timestamp default `CURRENT_TIMESTAMP`

#### Table: `public.GuestSession`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `GuestSession.tableSessionId` → `TableSession.id` (`GuestSession_tableSessionId_fkey`)
- **Columns**
  - `id` text
  - `tableSessionId` text
  - `guestToken` text
  - `updatedAt` timestamp
  - `status` text default `'active'::text`
  - `createdAt` timestamp default `CURRENT_TIMESTAMP`

#### Table: `public.MenuCategory`
- **RLS**: disabled
- **Primary key**: `id`
- **Columns**
  - `name` text
  - `id` int4 default `nextval('"MenuCategory_id_seq"'::regclass)`
  - `isActive` bool default `true`

#### Table: `public.MenuItem`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `MenuItem.categoryId` → `MenuCategory.id` (`MenuItem_categoryId_fkey`)
- **Columns**
  - `categoryId` int4
  - `name` text
  - `price` numeric
  - `id` int4 default `nextval('"MenuItem_id_seq"'::regclass)`
  - `preparationTime` int4 default `10`
  - `isAvailable` bool default `true`

#### Table: `public.Order`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `Order.tableSessionId` → `TableSession.id` (`Order_tableSessionId_fkey`)
  - `Order.guestSessionId` → `GuestSession.id` (`Order_guestSessionId_fkey`)
- **Columns**
  - `id` text
  - `tableSessionId` text
  - `guestSessionId` text
  - `specialNotes` text NULL
  - `updatedAt` timestamp
  - `status` text default `'pending'::text`
  - `preparationTime` int4 default `0`
  - `createdAt` timestamp default `CURRENT_TIMESTAMP`

#### Table: `public.OrderItem`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `OrderItem.orderId` → `Order.id` (`OrderItem_orderId_fkey`)
  - `OrderItem.menuItemId` → `MenuItem.id` (`OrderItem_menuItemId_fkey`)
- **Columns**
  - `id` text
  - `orderId` text
  - `menuItemId` int4
  - `quantity` int4
  - `price` numeric
  - `status` text default `'pending'::text`

#### Table: `public.Bill`
- **RLS**: disabled
- **Primary key**: `id`
- **Foreign keys**
  - `Bill.guestSessionId` → `GuestSession.id` (`Bill_guestSessionId_fkey`)
  - `Bill.orderId` → `Order.id` (`Bill_orderId_fkey`)
- **Columns**
  - `id` text
  - `guestSessionId` text
  - `orderId` text NULL
  - `guestToken` text
  - `subtotal` numeric
  - `tax` numeric
  - `total` numeric
  - `paymentMethod` text NULL
  - `paymentId` text NULL
  - `qrCodeUrl` text NULL
  - `paidAt` timestamp NULL
  - `status` text default `'pending'::text`
  - `createdAt` timestamp default `CURRENT_TIMESTAMP`

### Indexes (public)

```json
[{"indexdef":"CREATE UNIQUE INDEX \"Bill_guestToken_key\" ON public.\"Bill\" USING btree (\"guestToken\")","indexname":"Bill_guestToken_key","tablename":"Bill","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"Bill_pkey\" ON public.\"Bill\" USING btree (id)","indexname":"Bill_pkey","tablename":"Bill","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"GuestSession_guestToken_key\" ON public.\"GuestSession\" USING btree (\"guestToken\")","indexname":"GuestSession_guestToken_key","tablename":"GuestSession","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"GuestSession_pkey\" ON public.\"GuestSession\" USING btree (id)","indexname":"GuestSession_pkey","tablename":"GuestSession","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"MenuCategory_pkey\" ON public.\"MenuCategory\" USING btree (id)","indexname":"MenuCategory_pkey","tablename":"MenuCategory","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"MenuItem_pkey\" ON public.\"MenuItem\" USING btree (id)","indexname":"MenuItem_pkey","tablename":"MenuItem","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"Order_pkey\" ON public.\"Order\" USING btree (id)","indexname":"Order_pkey","tablename":"Order","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"OrderItem_pkey\" ON public.\"OrderItem\" USING btree (id)","indexname":"OrderItem_pkey","tablename":"OrderItem","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"Table_pkey\" ON public.\"Table\" USING btree (id)","indexname":"Table_pkey","tablename":"Table","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"Table_tableNumber_key\" ON public.\"Table\" USING btree (\"tableNumber\")","indexname":"Table_tableNumber_key","tablename":"Table","schemaname":"public"},{"indexdef":"CREATE UNIQUE INDEX \"TableSession_pkey\" ON public.\"TableSession\" USING btree (id)","indexname":"TableSession_pkey","tablename":"TableSession","schemaname":"public"}]
```

### Data export (public)

#### `public.Table` rows

```json
[{"id":1,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table1","tableNumber":1},{"id":2,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table2","tableNumber":2},{"id":3,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table3","tableNumber":3},{"id":4,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table4","tableNumber":4},{"id":5,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table5","tableNumber":5},{"id":6,"isActive":true,"qrCodeUrl":"https://cafe-ordering.com/qr/table0","tableNumber":0}]
```

#### `public.TableSession` rows

```json
[{"id":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0","status":"active","tableId":2,"createdAt":"2026-01-13T09:41:52.217","updatedAt":"2026-01-13T09:41:52.217"},{"id":"5c8d1be8-1fdf-4aac-aeb1-e2bb625a44a0","status":"completed","tableId":1,"createdAt":"2026-01-08T16:05:14.307","updatedAt":"2026-01-16T15:02:25.863"},{"id":"db6c0c9d-952e-48ed-8c40-f64c82fbfb50","status":"completed","tableId":1,"createdAt":"2026-01-16T15:10:51.341","updatedAt":"2026-01-17T04:58:17.877"},{"id":"e9fe96ad-b59e-45e4-8797-2c574711e7c9","status":"completed","tableId":1,"createdAt":"2026-01-17T05:09:50.308","updatedAt":"2026-01-17T05:13:41.385"},{"id":"7e634065-5f85-4f60-886f-12d8cefa5bfb","status":"completed","tableId":1,"createdAt":"2026-01-17T08:59:46.108","updatedAt":"2026-01-18T06:20:55.887"},{"id":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810","status":"active","tableId":1,"createdAt":"2026-01-31T06:04:51.386","updatedAt":"2026-01-31T06:04:51.386"}]
```

#### `public.GuestSession` rows

```json
[{"id":"3d2959a7-38d6-4549-8892-e83b8c1c6b57","status":"active","createdAt":"2026-01-13T09:41:52.217","updatedAt":"2026-01-13T09:41:52.217","guestToken":"guest_1768297312969_dqdtrwxdg","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"28a74017-4c61-4c26-8e10-5c99dae4a789","status":"active","createdAt":"2026-01-16T14:34:06.523","updatedAt":"2026-01-16T14:34:06.523","guestToken":"guest_1768574039264_rh3sus60t","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"7d0a759b-f412-4b9f-b0d8-34c3d95f7641","status":"completed","createdAt":"2026-01-08T16:05:14.724","updatedAt":"2026-01-16T15:02:27.511","guestToken":"cmk5n21yb0001fjg8729ohr88","tableSessionId":"5c8d1be8-1fdf-4aac-aeb1-e2bb625a44a0"},{"id":"2f12880e-acb3-4796-bf81-1912f34afb6a","status":"completed","createdAt":"2026-01-16T14:59:24.941","updatedAt":"2026-01-16T15:02:27.511","guestToken":"guest_1768575525439_vt1ypgz8r","tableSessionId":"5c8d1be8-1fdf-4aac-aeb1-e2bb625a44a0"},{"id":"1899572a-b964-430c-85e3-3c9fc61400be","status":"active","createdAt":"2026-01-16T17:40:33.975","updatedAt":"2026-01-16T17:40:33.975","guestToken":"guest_1768585216402_we73k4cxa","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"c14ec5f7-9490-4e24-ac2e-5e2a9ded3565","status":"active","createdAt":"2026-01-17T04:52:35.6","updatedAt":"2026-01-17T04:52:35.6","guestToken":"guest_1768625500781_ggqr1n29y","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"c24836b4-3f19-4aa2-83bd-b89520b5a156","status":"completed","createdAt":"2026-01-16T14:58:55.206","updatedAt":"2026-01-17T04:58:17.95","guestToken":"guest_1768575366102_20b93xeea","tableSessionId":"db6c0c9d-952e-48ed-8c40-f64c82fbfb50"},{"id":"9e44868f-7f01-44da-8f7e-ecc6ae618b9a","status":"completed","createdAt":"2026-01-16T15:44:41.652","updatedAt":"2026-01-17T04:58:17.95","guestToken":"guest_1768578271054_gtn5bxl3z","tableSessionId":"db6c0c9d-952e-48ed-8c40-f64c82fbfb50"},{"id":"1c845813-649d-4c9f-8e7e-4f19fdf81c91","status":"active","createdAt":"2026-01-17T09:08:34.905","updatedAt":"2026-01-17T09:08:34.905","guestToken":"guest_1768640894668_2qjl1guh3","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"0ce15239-afe6-47f7-8601-41ea09ce2c21","status":"active","createdAt":"2026-01-17T09:43:03.01","updatedAt":"2026-01-17T09:43:03.01","guestToken":"guest_1768641700723_80eemlb64","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"91fda48e-9fb0-4bc3-a9ae-3cb47e8fec0b","status":"active","createdAt":"2026-01-17T10:56:38.456","updatedAt":"2026-01-17T10:56:38.456","guestToken":"guest_1768647390507_r5ndglkv1","tableSessionId":"237cc903-58fa-46b5-a4aa-19f4f4ec25a0"},{"id":"e6a9da10-96b2-4dad-b31a-792147a78f20","status":"completed","createdAt":"2026-01-17T08:59:46.108","updatedAt":"2026-01-18T06:20:55.975","guestToken":"guest_1768640326872_pka58vbx1","tableSessionId":"7e634065-5f85-4f60-886f-12d8cefa5bfb"},{"id":"f626575e-9fb8-4ad4-96e1-4d240479cabd","status":"completed","createdAt":"2026-01-16T16:06:34.983","updatedAt":"2026-01-18T06:20:55.975","guestToken":"guest_1768579581606_7dy1w0fc4","tableSessionId":"7e634065-5f85-4f60-886f-12d8cefa5bfb"},{"id":"468c0de6-dcc3-4b66-bb86-fec2a6e3218b","status":"active","createdAt":"2026-01-17T05:09:50.308","updatedAt":"2026-01-31T06:04:51.386","guestToken":"guest_1768625355833_aoobylxev","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"},{"id":"23440a2a-2617-4ad9-9f52-a2eb1f01a67c","status":"active","createdAt":"2026-01-31T18:28:44.794","updatedAt":"2026-01-31T18:28:44.794","guestToken":"guest_1769884112887_okgvpj3h5","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"},{"id":"8350b12a-4d0c-4f5c-81ce-043f0f0db847","status":"active","createdAt":"2026-02-01T03:28:22.286","updatedAt":"2026-02-01T03:28:22.286","guestToken":"guest_1769916419705_mupubo3rw","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"},{"id":"2c30b6ce-7634-4f3f-a8fa-a39f66c2c726","status":"active","createdAt":"2026-02-02T07:34:45.331","updatedAt":"2026-02-02T07:34:45.331","guestToken":"guest_1769943672731_x91o46kty","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"},{"id":"ae6cd15b-1342-4d6e-a9ce-10e7fa9887b8","status":"active","createdAt":"2026-02-02T19:27:32.025","updatedAt":"2026-02-02T19:27:32.025","guestToken":"guest_1770060523043_gc0gfxqw6","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"},{"id":"97486555-e02b-40cb-9983-b6135c15ff40","status":"active","createdAt":"2026-02-07T13:48:20.544","updatedAt":"2026-02-07T13:48:20.544","guestToken":"guest_1770472057142_x6suyviv1","tableSessionId":"c9fe1b51-3050-40cf-9d7e-0bbf8d80b810"}]
```

#### `public.MenuCategory` rows

```json
[{"id":1,"name":"Tea","isActive":true},{"id":2,"name":"Desserts","isActive":true},{"id":3,"name":"Nachos","isActive":true},{"id":4,"name":"Snacks","isActive":true},{"id":5,"name":"Beverages","isActive":true},{"id":6,"name":"Main Course","isActive":true},{"id":7,"name":"Burgers","isActive":true},{"id":8,"name":"Hot Dogs","isActive":true}]
```

#### `public.MenuItem` rows

```json
[{"id":3,"name":"Tres Laches Sponge","price":120,"categoryId":2,"isAvailable":true,"preparationTime":15},{"id":7,"name":"Loaded Nachos","price":180,"categoryId":3,"isAvailable":true,"preparationTime":12},{"id":8,"name":"Veg Nachos","price":160,"categoryId":3,"isAvailable":true,"preparationTime":10},{"id":9,"name":"Nachos with Cheese","price":140,"categoryId":3,"isAvailable":true,"preparationTime":8},{"id":10,"name":"Peri Peri Fries","price":120,"categoryId":4,"isAvailable":true,"preparationTime":15},{"id":11,"name":"Chicken Fingers","price":200,"categoryId":4,"isAvailable":true,"preparationTime":18},{"id":12,"name":"Paneer Tikka Sandwich","price":150,"categoryId":4,"isAvailable":true,"preparationTime":12},{"id":13,"name":"Veg Cheese Grilled Sandwich","price":130,"categoryId":4,"isAvailable":true,"preparationTime":10},{"id":14,"name":"Watermelon Mojito","price":120,"categoryId":5,"isAvailable":true,"preparationTime":8},{"id":15,"name":"Coffee and Cookies","price":180,"categoryId":5,"isAvailable":true,"preparationTime":10},{"id":16,"name":"White Sauce Pasta","price":220,"categoryId":6,"isAvailable":true,"preparationTime":20},{"id":17,"name":"All American Pizza","price":280,"categoryId":6,"isAvailable":true,"preparationTime":25},{"id":18,"name":"Farmhouse Pizza","price":320,"categoryId":6,"isAvailable":true,"preparationTime":25},{"id":19,"name":"Thai Curry Rice","price":250,"categoryId":6,"isAvailable":true,"preparationTime":22},{"id":20,"name":"Green Thai Curry","price":240,"categoryId":6,"isAvailable":true,"preparationTime":22},{"id":21,"name":"Veg Burger","price":180,"categoryId":7,"isAvailable":true,"preparationTime":15},{"id":22,"name":"Chicken Crispy Burger","price":220,"categoryId":7,"isAvailable":true,"preparationTime":18},{"id":23,"name":"Paneer Tikka Hot Dog","price":160,"categoryId":8,"isAvailable":true,"preparationTime":12},{"id":24,"name":"Chicken Tikka Hot Dog","price":200,"categoryId":8,"isAvailable":true,"preparationTime":15},{"id":4,"name":"Choco Lava with Ice Cream","price":150,"categoryId":2,"isAvailable":true,"preparationTime":20},{"id":1,"name":"Black Tea With New Leaves","price":100,"categoryId":1,"isAvailable":true,"preparationTime":5},{"id":2,"name":"Green Tea ","price":20,"categoryId":1,"isAvailable":true,"preparationTime":5}]
```

#### `public.Order` rows

```json
[
  {"id":"caf6c992-de93-4274-950a-eca886a71651","status":"pending","createdAt":"2026-01-08T16:05:15.117","updatedAt":"2026-01-08T16:05:15.117","specialNotes":null,"guestSessionId":"7d0a759b-f412-4b9f-b0d8-34c3d95f7641","tableSessionId":"5c8d1be8-1fdf-4aac-aeb1-e2bb625a44a0","preparationTime":25},
  {"id":"2eafe949-93c6-487e-b63d-03bf9762c123","status":"pending","createdAt":"2026-01-08T16:05:59.818","updatedAt":"2026-01-08T16:05:59.818","specialNotes":null,"guestSessionId":"7d0a759b-f412-4b9f-b0d8-34c3d95f7641","tableSessionId":"5c8d1be8-1fdf-4aac-aeb1-e2bb625a44a0","preparationTime":5}
]
```

Note: `public.Order` had ~49 rows; only a short sample is shown above to keep this file readable. Re-export with paging if you want the full dump embedded here.

#### `public.OrderItem` rows

```json
[
  {"id":"c02c3f3f-8d46-47d8-ad57-2a81874653bd","price":20,"status":"pending","orderId":"caf6c992-de93-4274-950a-eca886a71651","quantity":1,"menuItemId":2},
  {"id":"edf80bbb-383d-4e95-8ded-f6c1cf3eb740","price":280,"status":"pending","orderId":"caf6c992-de93-4274-950a-eca886a71651","quantity":1,"menuItemId":17}
]
```

Note: `public.OrderItem` had ~74 rows; only a short sample is shown above to keep this file readable. Re-export with paging if you want the full dump embedded here.

#### `public.Bill` rows

```json
[]
```


