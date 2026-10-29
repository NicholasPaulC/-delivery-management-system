# Design changes from Assignment 2: notes for the A3 report

These notes list every difference between the A2 design and the final
implementation, grouped by the Assignment 3 marksheet headings. **Rewrite them in
your own words** in the PDF report. The final class diagram is `class-diagram.png`
(source: `class-diagram.mmd`).

---

## Part I (a): Class-level changes and non-changes

### Classes kept from A2 (non-changes)

| A2 class | Kept because |
|---|---|
| DeliveryManagementSystem | Still the single entry point (Facade) and still a Singleton. The UI calls only this class. |
| Customer, OfficeStaff, DeliveryStaff | Real actors in the case study. Each now has the behaviour its CRC card promised (see Part I(b)). |
| DeliveryRequest | Still the central record that owns the lifecycle and the tracking ID. |
| Quote, Payment, Parcel | Same meaning as in A2. Parcel and Payment are implemented as **data holders**, which A2's notes on struct-like classes allow. |
| StaffAvailability | Kept as a separate class so availability rules (and future shift times) can grow without changing DeliveryStaff. |
| DeliveryScheduler, DeliveryStatistics | Kept as services so DeliveryManagementSystem does not become a god class. |

### Classes added

| New class | Why it was needed |
|---|---|
| **DataStore** (Repository) | A2 had no class that *holds* all customers, staff and requests. DeliveryStatistics "retrieved from DeliveryRequest", but no object owned the collection. The implementation needs one place to find, add, remove and save records. |
| **Validator** | Input rules were scattered in A2 (and in the first draft of the code, so create and edit applied different rules). One class keeps the rules consistent. It also supports A1's usability requirement and heuristic H5. |
| **ValidationError** | Separates rule-breaking input (shown to the user in plain language) from programming errors (logged). |

### Classes discarded or not used

| Item | Reason |
|---|---|
| `QuoteCalculator` (collaborator on Parcel's CRC card) | Never defined in A2. This was an error. Quotes are priced manually by office staff, which is A1's "manual quote" variant. |
| Payment subclasses Card / Cash / Cheque / Account (A2 §3.1) | The CRC cards said "Super Class: N/A", which contradicts these subclasses. Payments are simulated, so a `method` attribute (cash/card) is enough; subclasses would have no different behaviour. |
| OfficeStaff subclasses Staff / Managers (A2 §3.1) | The same contradiction. No requirement gives managers different behaviour. |
| DeliveryStatus | Still not a class, as A2 decided. It is a validated string constant (`STATUS`), and DeliveryRequest controls every transition. |

### UI and storage (new in A3, excluded from A2 on purpose)

- **UI:** page templates (`pages/`), views (`js/views/`) and controllers (`js/ui/`). They are plain functions, not domain classes, and they talk only to the facade.
- **Persistence:** browser `localStorage` (the spec allows files instead of a database). Each class has a static `fromJSON()` so saved data becomes real objects again. Without this, methods were missing after a reload; the first draft failed with "this.quote.accept is not a function".

---

## Part I (b): Responsibility and collaborator changes

| Class | A2 responsibility | A3 implementation | Change? |
|---|---|---|---|
| OfficeStaff | Log request on behalf of customer | `logRequest(customer, details)` | Kept |
| OfficeStaff | Prepare quote | `prepareQuote(...)` creates the Quote and attaches it | Kept |
| OfficeStaff | Send quote to customer | Shown on screen. No email or SMS, because there is no messaging system. | Simplified |
| Customer | Accept or decline quote | `acceptQuote()` / `declineQuote()`, recorded by office staff on the customer's behalf (A1 assumption 1) | Kept; decline added in code |
| Customer | Place request directly (self-service) / track by ID | Not implemented: only the office-staff interface was built (A1 assumption: office staff handle requests first) | Deferred |
| DeliveryScheduler | Check availability, assign staff | `availableStaff()`, `assign()`. Office staff **choose** the staff member, and the scheduler only offers valid choices. This resolves the A1/A2 ambiguity (manual vs automatic allocation). | Clarified |
| DeliveryScheduler | "Updates scheduling when availability changes" | Dropped: unavailable staff are simply no longer offered | Removed |
| StaffAvailability | "Uses DeliveryScheduler…" | Circular dependency removed. StaffAvailability knows nothing about the scheduler; the scheduler asks it `canTakeDelivery()`. | Fixed error |
| DeliveryStaff | Pickup, record payment, confirm delivery or failure | `confirmPickup`, `collectPayment`, `confirmDelivery`, `reportFailedDelivery`. Each checks the job is assigned to that staff member. | Kept |
| Payment | "Coordinates with DMS to log the transaction" (A2 scenario 7.3) | Not on any CRC card. Payment is a data holder, and DeliveryStaff creates it. | Fixed inconsistency |
| DeliveryRequest | Lifecycle, tracking ID, link quote/staff/payment | Every state change is a method that refuses invalid transitions (`requireStatus`). Adds `declined` and `failed` states. | Extended |
| DeliveryStatistics | Statistics per period and per staff | `summary(period, staffId)`: daily, last 7/30 days, last 12 months, year-to-date, all time | Kept |
| DeliveryManagementSystem | Start services; give access to scheduling and statistics | Also validates input and saves after each operation, delegating storage to DataStore so it stays a coordinator | Extended |

---

## Part I (c): Dynamic aspects

### Bootstrap (changed)

A2 created only DeliveryScheduler and DeliveryStatistics. Final order (`js/main.js`):

1. The browser loads the scripts in dependency order (see `index.html`).
2. `main.js` inserts the page templates.
3. `DeliveryManagementSystem.getInstance()` runs. It:
   1. calls `DataStore.load()`, which restores saved data with `fromJSON()` or else builds demo data, then
   2. creates `OfficeStaff`, then `DeliveryScheduler(store)`, then `DeliveryStatistics(store)`.
4. UI event listeners are connected.
5. `render()` draws the first page.

**Reset demo** keeps the same Singleton instance and only rebuilds its data and services. The first draft created a second instance, which broke the Singleton.

### Scenarios (A2 §7)

- **7.1 Accept quote → allocate staff:** as designed, except that A2 had the request wait for an automatic retry when no staff were free. Now the office staff get a message telling them to free up or mark a staff member available.
- **7.2 Log request → quote:** as designed. Validation is now done by Validator before the request is created, so DeliveryRequest is never built from invalid data.
- **7.3 Pickup and payment:** the order is fixed as pickup → payment (method required) → deliver *or* fail. Payment no longer talks to DMS.
- **7.4 Statistics:** DeliveryStatistics reads requests through DataStore, not "from DeliveryRequest".
- **New scenarios:** decline quote, failed delivery, and staff availability management (add, toggle, remove with a busy check).

---

## Part II: Points for "Discussion of the A2 design"

- **Good:**
  - The small class set.
  - Facade and Singleton were appropriate and survived implementation.
  - Keeping DMS from becoming a god class.
  - Status treated as state, not a class.
  - DeliveryRequest as the central record.
- **Missing:**
  - No repository or data store.
  - No validation responsibility.
  - No decline or failed states in the lifecycle.
  - No payment method.
  - No login or access control, although A1 required it (still out of scope).
- **Flawed:**
  - `QuoteCalculator` was referenced but never defined.
  - The subclasses in §3.1 contradicted the CRC cards.
  - StaffAvailability ↔ DeliveryScheduler was circular.
  - Heuristics H8/H9 (abstract base classes) apply to nothing in the design.
  - Scenario 7.3 used collaborations missing from the CRC cards.
  - "ULM" typo in the glossary.
- **Interpretation needed:**
  - Who assigns staff: office staff (A1) or the scheduler (A2)?
  - When payment happens: at pickup or at delivery?
  - What "send quote to customer" means without a messaging system.
  - How statistics periods are defined.

## Part IV: Architecture style (suggested)

**Layered architecture**, with an MVC-style split in the presentation layer:

1. **Presentation:** `pages/`, `js/views/` (views) and `js/ui/` (controllers).
2. **Application / Facade:** `DeliveryManagementSystem`.
3. **Domain:** models (`js/models/`) and services (`DeliveryScheduler`, `DeliveryStatistics`), with `Validator`.
4. **Data access:** `DataStore` (Repository) over `localStorage`.

Constraint: each layer calls only the layer below it. For example, views never call DataStore directly.

## Implementation facts for Parts V and VI

- Language: JavaScript (ES2022 classes) with HTML5/CSS3. No external libraries.
- Coding standard: Google JavaScript Style Guide (see README), with JSDoc on every member.
- Compilation evidence: `npm run check` (TypeScript 6.0.3, `checkJs`) reports 0 errors. The browser console also shows no errors.
