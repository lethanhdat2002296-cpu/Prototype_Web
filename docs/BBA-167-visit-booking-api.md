# [Prototype] BBA-167 — API đặt lịch tham quan từ website + Leads, Enquiries, Contacts

Tài liệu bàn giao cho nhóm làm Prototype Web (Sprint 6). Nguồn nghiệp vụ: FRS `FRS_API_Dat_Lich_Tham_Quan_BBA-167_v0.1` (US-001, US-002; BR-001..010; VAL-001..003; AC-001..013). Bản dựng mẫu đã chạy ở nhánh `claude/inspiring-noether-t4tdm6` của repo Prototype_Web; nhóm prototype đối chiếu, chỉnh lại theo chuẩn của repo rồi đưa lên `main`.

## 1. Mục tiêu

- Test được hai luồng API khi chưa có EMS thật: EMS giả chạy trong trình duyệt, đọc và ghi trên dữ liệu demo của prototype.
- Xem được kết quả trên giao diện: Leads, Enquiries, Contacts và màn Calender.
- Chạy lại được toàn bộ Acceptance Criteria của FRS bằng một nút, ra PASS / FAIL từng điều kiện.

## 2. Bắt buộc: Calendar dùng chung với màn Calender

API không có dữ liệu lịch riêng. Mọi khung giờ, số chỗ và lượt tham quan lấy từ store của màn Calender, để màn Calender và API luôn khớp nhau.

| Hạng mục | Quy định |
|---|---|
| Store | Dùng `CAL_KEY` (`s6-calendar-v7`) qua `loadCal()` / `saveCal()` trong `sprint6/calendar-data.js`. Không tạo store lịch thứ hai. |
| Slot | Lấy bằng `slotsOn(db, date)`. Slot sinh từ `SCHEDULES` (Visit Slot Schedule, BBA-63); trạng thái, ngày nghỉ, event huỷ Slot đã được `slotsOn` tính sẵn. |
| Slot còn trống (BR-002) | `status === 'Available'`, `!excluded`, `booked < cap`, chưa qua giờ bắt đầu (`!slotPassed(s)`). Slot `Canceled`, `Pending approve`, hết chỗ, trùng ngày nghỉ không trả về. |
| Số chỗ còn trống | `cap - booked`; `booked` là số lượt tham quan không `Cancelled` trên Slot (`db.visits`). |
| Lượt tham quan tạo từ API | Thêm vào `db.visits`, cùng cấu trúc lượt tham quan hiện có: `{ id, slot, type, date, start, end, centre, host, parent, child, enquiry, status: 'Confirmed', source: 'Website self-booking', at }`. |
| Kết quả mong đợi | Đặt lịch xong, màn Calender hiện ngay ô "Tour · <tên phụ huynh> · Confirmed" ở đúng Centre, ngày, giờ; ô Slot giảm 1 chỗ ("1 of 2 free"). Lượt tham quan cũng hiện ở mục Visits của Enquiry. |
| Khác biệt chấp nhận | Màn Calender vẫn hiện Slot trống của hôm nay dù đã qua giờ; API không trả các Slot này (BR-002: chưa qua thời điểm gọi API). |

Kiểm tra khớp: mở Website simulator, chọn Tampines, ghi lại 3 khung đầu và số chỗ; đặt khung đầu; mở Calender tuần đó, đối chiếu ô lượt tham quan và số chỗ còn lại.

## 3. Dữ liệu CRM demo

Store riêng `s6-crm-v1` (`sprint6/crm-data.js`), dùng `store()` / `save()` của `s6.js`.

| Đối tượng | Trường chính |
|---|---|
| Contact | `id` (C-xxxx), `fullName`, `phone`, `email`, `idType` (NRIC / FIN / MyKad / Passport), `idNumber`, `centres` (Centre Sharing), `source`, `createdAt` |
| Lead | `id` (L-xxxx), `firstName`, `lastName`, `dob` (ISO), `email`, `status` (New, In progress, Enrolled, Closed, Inactive), `closedAt`, `centre`, `centres` (Centre Sharing), `source`, `createdAt` |
| Relationship | `contactId`, `leadId`, `type: 'Parent/guardian'`, `relation` |
| Enquiry | `id` (E-xxxx), `leadId`, `brand`, `centre`, `level`, `session`, `startDate` (ISO), `status` (New, In progress, Closed, Inactive), `source`, `channel`, `owner`, `notes`, `createdAt` |
| Reference Log | `id`, `leadId`, `source`, `campaign`, `centre`, `at`, `note` |
| API log | `id`, `at`, `method`, `path`, `request`, `status`, `response`, `trace` (các bước xử lý), `source` (Website / Console), `outcome` (Lead, Contact, Enquiry tạo mới hay dùng lại) |

Dữ liệu mẫu (để demo các nhánh kiểm tra trùng):

| Bản ghi | Mục đích |
|---|---|
| Lead L-3001 Ethan Lee, In progress, Tampines | Lead đang xử lý |
| Lead L-3002 Chloe Ong, Closed 01/2026, Bukit Timah | Closed chưa quá 3 năm → mở lại New khi trùng |
| Lead L-3004 Aisyah Rahman, Closed 06/2022 | Closed quá 3 năm → không đối chiếu |
| Lead L-3005 Noah Teo, Inactive | Inactive → không đối chiếu |
| Contact C-1001 Grace Lee có NRIC; C-1004 Farah Rahman có MyKad | Đối chiếu theo mã định danh |
| Enquiry E-5001..E-5003 | Enquiry đang mở / đã đóng |

Mã Centre và Country dùng trong API:

| Mã | Centre | Country |
|---|---|---|
| TAM | Small Wonder Tampines | SG (Singapore) |
| BKT | Small Wonder Bukit Timah | SG |
| ALU | Agape Little Uni | SG |
| LVW | Learning Vision Woodlands | SG |
| SKL | Small Wonder Kuala Lumpur | MY (Malaysia) |

## 4. Hợp đồng API (mock)

### 4.1 Luồng 1 — `GET /v1/visit-slots?country=SG&centre=TAM` (US-001)

- `centre` bắt buộc. `country` không bắt buộc, chỉ dùng kiểm tra Centre thuộc Country; không lưu (BR-001).
- Trả các Slot còn trống theo mục 2 trong 28 ngày tới, sắp theo ngày, giờ bắt đầu.

```json
{
  "country": "SG",
  "centre": { "code": "TAM", "name": "Small Wonder Tampines" },
  "slots": [
    { "slotId": "TAM-20261223-1000", "centre": { "code": "TAM", "name": "Small Wonder Tampines" },
      "date": "23/12/2026", "start": "10:00", "end": "10:45", "visitType": "Tour", "remaining": 2 }
  ]
}
```

- Lỗi VAL-001 (thiếu Centre, Centre không tồn tại, Centre không thuộc Country): HTTP 400 `{ "errorCode": "INVALID_CENTRE", "message": "Centre không hợp lệ." }`, không có `slots`.
- Centre không còn Slot: HTTP 200, `slots: []`.

### 4.2 Luồng 2 — `POST /v1/visit-bookings` (US-002)

```json
{
  "slotId": "TAM-20261223-1000",
  "parent": { "fullName": "Anna Tan", "phone": "+6581112222", "email": "anna.tan@example.com", "idType": "", "idNumber": "" },
  "child": { "firstName": "Mia", "lastName": "Tan", "dateOfBirth": "10/03/2023" },
  "preferences": { "level": "K1", "session": "Full Day", "startDate": "01/02/2027" },
  "notes": "Booked from the website",
  "campaign": "Website"
}
```

- Bắt buộc (BR-004): `slotId`, `parent.fullName`, `parent.phone`, `child.firstName`, `child.lastName`.
- Định dạng: điện thoại 8–15 chữ số (cho phép `+`, khoảng trắng); email hợp lệ; ngày `dd/mm/yyyy`; `level` thuộc Infant Care, Playgroup, Pre-Nursery, Nursery, K1, K2; `session` thuộc Full Day, Half Day (AM), Half Day (PM), Extended Full Day, Flexi Care 3, Emergency Care.

| Kết quả | HTTP | Body |
|---|---|---|
| Thành công | 201 | `{ "result": "success", "enquiryId": "E-5004", "centre": {…}, "date": "23/12/2026", "start": "10:00", "end": "10:45" }` |
| Thiếu / sai trường (VAL-002) | 400 | `{ "errorCode": "INVALID_INPUT", "message": "Dữ liệu không hợp lệ.", "fields": [{ "field": "parent.phone", "error": "required" }] }` |
| Slot không đặt được (VAL-003) | 409 | `{ "errorCode": "SLOT_UNAVAILABLE", "message": "Khung giờ đã hết chỗ, vui lòng chọn khung giờ khác." }` |
| Lỗi khi lưu (giả lập BR-010) | 500 | `{ "errorCode": "INTERNAL_ERROR", "message": "Không lưu được lượt tham quan." }` |

Phản hồi không trả dữ liệu CRM của bản ghi trùng. Kết quả kiểm tra trùng chỉ ghi vào API log.

### 4.3 Thứ tự xử lý một yêu cầu đặt lịch

1. Kiểm tra dữ liệu (VAL-002), rồi kiểm tra lại Slot theo mục 2 (BR-005, VAL-003). Lỗi thì dừng, không tạo gì.
2. Lead (BR-006): trùng khi họ tên trẻ (không phân biệt hoa thường, dấu, khoảng trắng thừa) giống nhau **và** (email giống nhau **hoặc** ngày sinh giống nhau). Bỏ qua Lead Inactive và Lead Closed quá 3 năm. Trùng: dùng lại; Lead Closed → New; ghi Reference Log; thêm Centre của Slot vào Centre Sharing nếu thiếu. Không trùng: tạo Lead New, Centre là Centre của Slot.
3. Contact (BR-007): cả hai có mã định danh thì so mã; nếu không, so đồng thời họ tên, điện thoại, email. Trùng: dùng lại, không sửa thông tin, thêm Centre vào Centre Sharing nếu thiếu. Không trùng: tạo Contact.
4. Relationship Contact – Lead loại Parent/guardian: tạo nếu chưa có.
5. Enquiry (BR-008): trong các Enquiry của Lead không Closed / Inactive, trùng khi khớp đủ Brand, Centre, Preferred Level, Preferred Start Date, Preferred Session; trường trống không coi là khớp. Trùng: dùng lại. Không trùng: tạo Enquiry New, Source `Website form`, Channel `Website`.
6. Tạo lượt tham quan vào store Calender (mục 2); Slot giảm 1 chỗ (BR-009).
7. Toàn bộ bước 2–6 làm trên bản sao dữ liệu; chỉ ghi khi mọi bước thành công (BR-010). Hai yêu cầu giành chỗ cuối được xử lý lần lượt: yêu cầu đến trước được đặt, yêu cầu sau nhận 409 (BR-005).
8. Ghi API log cho mọi lần gọi, kể cả lỗi.

## 5. Giao diện

### 5.1 Menu

Nhóm **Enquiry & Enrolment** (Sprint 6) thêm: Leads, Enquiries, Contacts, Visit booking API. Leads, Enquiries, Contacts dùng chung một màn, mỗi mục mở đúng tab; chỉ mục đang mở được tô sáng.

### 5.2 Leads, Enquiries, Contacts

- Danh sách theo mẫu Rating Scales: ô tìm kiếm, lọc Centre, lọc trạng thái (Leads, Enquiries), tổng số; thao tác dòng trong menu ⋯ (View).
- Cột:
  - Leads: Lead ID, Child name, Date of birth, Status, Centre, Centre Sharing, Contacts, Enquiries, Created.
  - Enquiries: Enquiry ID, Lead, Brand, Centre, Preferred Level, Preferred Session, Preferred Start Date, Status, Source · Channel, Visits, Owner, Created.
  - Contacts: Contact ID, Name, Phone, Email, ID document (che, chỉ hiện 4 ký tự cuối), Centre Sharing, Leads, Created.
- Bản ghi tạo từ website có nhãn **Website**; bản ghi tạo trong 10 phút gần nhất tô nền nhạt.
- View mở hộp chi tiết chỉ đọc:
  - Lead: thông tin, Relationships, Enquiries, Reference Log.
  - Enquiry: thông tin, Visits (lấy từ store Calender).
  - Contact: thông tin, Leads.
  - Mã bản ghi liên quan bấm được để mở chi tiết bản ghi đó.
- Phạm vi theo role: HQ Admin thấy mọi Centre; Enrolment staff · Small Wonder thấy Centre thuộc Brand Small Wonder; Centre Director · Tampines thấy Tampines.
- Màn tự cập nhật khi API Lab ghi dữ liệu ở khung khác (sự kiện `storage`).
- Chưa làm tạo, sửa, xoá Lead / Enquiry / Contact (thuộc các ticket CRUD riêng).

### 5.3 Visit booking API (4 tab)

| Tab | Nội dung |
|---|---|
| Website simulator | Giả lập trang web công khai: chọn Country → Centre → danh sách khung giờ (8 ngày đầu, "x left") → form phụ huynh, trẻ, nhu cầu, ghi chú → Book visit. Nút "Fill sample parent". Bên phải hiện request, response, các bước EMS xử lý. Lỗi hiện dưới đúng trường. |
| API console | Chọn GET / POST, nhập tham số hoặc JSON, Send. Nút "Use first free TAM slot", "Send twice at once" (thử BR-005; dùng Slot còn 1 chỗ để thấy yêu cầu thứ hai nhận 409). Hiện lệnh curl tương ứng để sau test EMS thật. |
| Test scenarios | Bảng AC (mục 6): Rules, Given, When, Then, Result; nút Run từng dòng và Run all; mỗi kịch bản chạy trên bản sao dữ liệu, không lưu. Kết quả PASS / FAIL kèm từng điều kiện và response. |
| API log | Mọi lần gọi từ website simulator và console, mới nhất trước: thời điểm, nguồn, lệnh, HTTP, kết quả kiểm tra trùng; Details mở request, response, các bước. Nút Clear log. |

Nút **Reset CRM demo data** (có xác nhận): đưa Leads, Enquiries, Contacts, API log về dữ liệu mẫu và xoá các lượt tham quan có `source: 'Website self-booking'` khỏi Calender.

## 6. Kịch bản kiểm thử (tab Test scenarios và `tests/visit-api.test.js`)

| ID | Given | When | Then |
|---|---|---|---|
| AC-001 | Slot A sức chứa 2 chưa đặt; Slot B sức chứa 2 đã đủ | GET centre TAM | Có A, remaining 2; không có B; sắp theo ngày, giờ |
| AC-002 | Slot X Canceled, Slot Y Pending approve | GET centre TAM | X, Y không có |
| AC-003 | TAM thuộc Singapore | GET country MY, centre TAM | 400 INVALID_CENTRE "Centre không hợp lệ.", không có danh sách |
| AC-004 | Mọi Slot của LVW trong 28 ngày đã đủ | GET centre LVW | 200, `slots` rỗng |
| AC-005 | S1 sức chứa 2; chưa có Anna Tan, Mia Tan | POST đặt S1 | Tạo Contact, Lead, Relationship, Enquiry New tại TAM, lượt tham quan; S1 còn 1; trả enquiryId; Calender có lượt tham quan |
| AC-006 | Như AC-005 | Phụ huynh khác đặt S1 cho Leo Lim | 201; S1 hết chỗ; GET không còn S1 |
| AC-007 | S1 còn 1 chỗ | Hai yêu cầu gần như cùng lúc | Yêu cầu 1: 201; yêu cầu 2: 409, không tạo bản ghi; không có số chỗ âm |
| AC-008 | Lead Mia Tan, sinh 10/03/2023, In progress, Centre Sharing BKT | Đặt Slot TAM cho Mia Tan cùng ngày sinh | Không tạo Lead; có Reference Log; thêm TAM; giữ In progress |
| AC-009 | Lead Mia Tan Closed 1 năm trước | Đặt lịch khớp Lead | Dùng Lead cũ, chuyển New, có Reference Log |
| AC-009b | Lead Mia Tan Closed 4 năm trước | Đặt lịch | Tạo Lead mới; Lead cũ giữ Closed |
| AC-010 | Contact Anna Tan cùng họ tên, điện thoại, email; không mã định danh; Centre Sharing BKT | Đặt Slot TAM (họ tên viết hoa / thường khác, điện thoại có khoảng trắng) | Không tạo Contact; không đổi thông tin; thêm TAM; có Relationship |
| AC-011 | Lead có Enquiry New tại TAM, K1, 01/02/2027, Full Day | Đặt cùng Level, Start Date, Session | Không tạo Enquiry; trả mã Enquiry cũ; lượt tham quan gắn Enquiry cũ; Slot −1 |
| AC-012 | Như AC-011 | Đặt với Half Day (AM) | Tạo Enquiry mới; Slot −1 |
| AC-013 | — | POST thiếu số điện thoại | 400 INVALID_INPUT, trường `parent.phone`; không tạo bản ghi; số chỗ không đổi |
| BR-010 | S1 còn 2 chỗ; giả lập lỗi khi lưu lượt tham quan | POST đặt S1 | 500; không giữ Contact, Lead, Enquiry nào; số chỗ không đổi |

## 7. Định nghĩa hoàn thành

- [ ] `node --test tests/visit-api.test.js` pass toàn bộ; các test cũ trong `tests/` vẫn pass (chạy từng file).
- [ ] Run all trên tab Test scenarios: 15 / 15 PASS.
- [ ] Kiểm tra khớp Calender theo mục 2: đặt qua Website simulator → Calender hiện lượt tham quan đúng ô, số chỗ giảm đúng; GET trả cùng số chỗ với Calender.
- [ ] Huỷ Slot hoặc thêm ngày nghỉ trên Calender / Public Holidays → GET không còn trả Slot đó.
- [ ] Leads, Enquiries, Contacts hiện bản ghi mới ngay sau khi đặt, đúng nhãn Website, đúng liên kết.
- [ ] Đổi role: phạm vi Centre đúng mục 5.2.
- [ ] Menu ⋯ theo quy ước trong `AGENTS.md` (chỉ mở một menu, Esc và bấm ra ngoài thì đóng, dòng cuối bấm được).
- [ ] Deploy lên `main` và kiểm tra lại trên site.

## 8. Giả định riêng của bản mock (FRS chưa quy định)

| Hạng mục | Giả định |
|---|---|
| Mã lỗi HTTP | 400 dữ liệu sai, 409 hết chỗ, 500 lỗi hệ thống; mã `INVALID_CENTRE`, `INVALID_INPUT`, `SLOT_UNAVAILABLE`, `INTERNAL_ERROR`. |
| Khoảng ngày Luồng 1 | 28 ngày tới. |
| Mã Slot | `<mã Centre>-<yyyymmdd>-<hhmm>`, ví dụ `TAM-20261223-1000`. |
| Owner của Enquiry mới | Host của Slot. |
| Email của Lead mới | Email phụ huynh gửi kèm. |
| Nhiều Lead cùng trùng | Dùng Lead tạo gần nhất. |
| Ngưỡng loại trừ Lead Closed | 3 năm tính từ `closedAt`. |

## 9. File của bản dựng mẫu

| File | Vai trò |
|---|---|
| `sprint6/crm-data.js` | Store CRM demo, mã Centre / Country, hàm chuẩn hoá so trùng |
| `sprint6/visit-api.js` | Hai endpoint mock, kiểm tra trùng, giao dịch trọn vẹn, API log |
| `sprint6/visit-api-scenarios.js` | Kịch bản AC dùng chung cho tab Test scenarios và test Node |
| `sprint6/crm.html` | Màn Leads, Enquiries, Contacts |
| `sprint6/api-lab.html` | Màn Visit booking API |
| `tests/visit-api.test.js` | Test Node cho mọi kịch bản |
| `index.html` | Thêm menu, pane `crm`, `apilab` |
