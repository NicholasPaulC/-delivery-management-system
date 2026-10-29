# Delivery Management System — Your Order We Deliver

SWE30003 Software Architectures and Design, Assignment 3 (Group 3, Tue 15:30).

A web-based Delivery Management System for office staff of *Your Order We Deliver*.
It covers the delivery workflow from logging a request to completing (or failing) the
delivery, plus staff availability management and delivery statistics.

## Implemented business areas

Business areas are numbered as in the Assignment 1 SRS (section 2).

| # | Business area (A1 task) | Where in the app |
|---|---|---|
| 1 | Delivery request (2.1): create, edit, delete | Delivery requests → New request / View details |
| 2 | Generate quote (2.2) and quote acceptance or decline (2.3) | Request record → Prepare quote, Customer accepts / declines |
| 3 | Staff allocation (2.4) | Accepted request → Assign delivery staff |
| 4 | Parcel pickup / payment (2.5) and parcel delivery or failed delivery (2.6) | Assigned request → Confirm pickup → Record payment → Mark delivered / Report failed |
| 5 | Staff availability management (2.7): add, mark (un)available, remove | Delivery staff page |
| 6 | Delivery statistics (2.8): daily, weekly, monthly, yearly, YTD, per staff | Analytics page |

Payments are **simulated**, as allowed by the specification: the system records the
amount and method (cash or card) and shows a confirmation message. No real payment
is processed.

## How to run

No installation, server or build step is needed.

1. Unzip the folder.
2. Open `index.html` in a modern browser (Chrome, Edge, Firefox or Safari).
3. The app starts with example data. **Reset demo** (top right) restores it at any time.

Data is saved in the browser's `localStorage`, so changes survive a page reload.

## Development and test platform

> **Group: fill these in with the machine(s) you actually used.**

- Operating system: _e.g. Windows 11 23H2 / macOS 15_
- Editor / IDE: _e.g. Visual Studio Code 1.9x_
- Browser used for testing: _e.g. Google Chrome 1xx_
- Language: JavaScript (ECMAScript 2022, ES6 classes), with HTML5 and CSS3 for the UI
- Static checking ("compilation"): TypeScript compiler 6.0.3 in `checkJs` mode

## Checking that the code compiles

JavaScript has no separate compile step, so the TypeScript compiler is used to
type-check every JavaScript file against its JSDoc type annotations. Node.js 18 or
newer is needed.

```bash
npm install      # installs the TypeScript compiler only
npm run check    # runs: tsc -p tsconfig.json
```

The command prints nothing and exits with code 0 when there are no errors. Take a
screenshot of this, and of the browser's developer console (F12 → Console) showing
no errors, as compilation evidence.

## Coding standard

The code follows the **Google JavaScript Style Guide**
(<https://google.github.io/styleguide/jsguide.html>):

- 2-space indentation, single quotes, semicolons, `'use strict'`
- `const` / `let` only (no `var`); arrow functions for callbacks
- `UpperCamelCase` for classes, `lowerCamelCase` for methods and variables,
  `CONSTANT_CASE` for constants
- JSDoc on every class, method and file (`@fileoverview`, `@param`, `@return`,
  `@throws`), type-checked by the TypeScript compiler
- Braces on all multi-line blocks; one statement per line

Documented deviation: the column limit is 100 characters instead of 80, to keep
HTML template lines readable. `.editorconfig` applies the indentation settings in
most editors.

## Project structure

```
index.html              Page shell; loads the scripts in dependency order
css/styles.css          Styles
pages/*.js              HTML templates for the four pages
js/core/utils.js        Constants, helpers, ValidationError
js/core/validator.js    Validator: every input rule in one place
js/core/storage.js      DataStore: repository of all records + localStorage persistence
js/core/system.js       DeliveryManagementSystem: Facade + Singleton entry point
js/models/people.js     Customer, OfficeStaff, DeliveryStaff, StaffAvailability
js/models/delivery.js   DeliveryRequest, Quote, Parcel, Payment
js/services/scheduler.js   DeliveryScheduler: staff allocation
js/services/statistics.js  DeliveryStatistics: reporting
js/data/demo.js         Example data
js/ui/*.js              Controllers: navigation, forms, actions
js/views/*.js           Views: draw each page from the data
js/main.js              Bootstrap
```
