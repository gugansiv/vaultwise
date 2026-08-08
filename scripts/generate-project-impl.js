const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, PageNumber, NumberFormat, SectionType,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableLayoutType, TableOfContents, PageBreak,
} = require('docx');

// ─── Palette: DM-1 Deep Cyan (Tech / AI) ───
const coverPalette = {
  bg: "162235", titleColor: "FFFFFF", subtitleColor: "B0B8C0",
  metaColor: "90989F", footerColor: "687078", accent: "37DCF2",
};
const tablePalette = {
  headerBg: "1A3A4A", headerText: "FFFFFF",
  accentLine: "37DCF2", innerLine: "D0E0E8", surface: "F0F8FC",
};

// Body colors (Cool + Light + Active = Dawn Mist Tech)
const P = {
  primary: "0A1628", body: "1A2B40", secondary: "6878A0",
  accent: "37DCF2", surface: "F4F8FC",
};
const c = (hex) => hex.replace("#", "");

// ─── Border helpers ───
const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };

// ─── Title layout helpers (from design-system.md) ───
function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  const charWidth = (pt) => pt * 20;
  const charsPerLine = (pt) => Math.floor(maxWidthTwips / charWidth(pt));
  let titlePt = preferredPt;
  let lines;
  while (titlePt >= minPt) {
    const cpl = charsPerLine(titlePt);
    if (cpl < 2) { titlePt -= 2; continue; }
    lines = splitTitleLines(title, cpl);
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) {
    const cpl = charsPerLine(minPt);
    lines = splitTitleLines(title, cpl);
    titlePt = minPt;
  }
  return { titlePt, titleLines: lines };
}

function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  const breakAfter = new Set([
    ...' \t', '-', '_', '/', '(', ')', '[', ']', ':', '.', ',', ';',
  ]);
  const lines = [];
  let remaining = title;
  while (remaining.length > charsPerLine) {
    let breakAt = -1;
    for (let i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      const limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (let i = charsPerLine + 1; i < limit; i++) {
        if (breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    const last = lines.pop();
    lines[lines.length - 1] += last;
  }
  return lines;
}

function calcCoverSpacing(params) {
  const { titleLineCount = 1, titlePt = 36, hasSubtitle = false, hasEnglishLabel = false, metaLineCount = 0, fixedHeight = 800, pageHeight = 16838, marginTop = 0, marginBottom = 0 } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - marginTop - marginBottom - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight + metaHeight + fixedHeight + implicitParaHeight;
  const remainingSpace = usableHeight - contentHeight;
  const safeRemaining = Math.max(remainingSpace, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  return { topSpacing, midSpacing: Math.max(safeRemaining - topSpacing - bottomSpacing, 0), bottomSpacing };
}

// ─── Cover builder: R1 Pure Paragraph Left ───
function buildCoverR1(config) {
  const CP = config.palette;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 24);
  const titleSize = titlePt * 2;
  const spacing = calcCoverSpacing({ titleLineCount: titleLines.length, titlePt, hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel, metaLineCount: (config.metaLines || []).length, fixedHeight: 400 });
  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: CP.accent, space: 12 };
  const children = [];
  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));
  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: CP.accent, space: 8 } },
      children: [new TextRun({ text: config.englishLabel.split("").join("  "), size: 18, color: CP.accent, font: { ascii: "Calibri" }, characterSpacing: 40 })],
    }));
  }
  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true, color: CP.titleColor, font: { ascii: "Arial" } })],
    }));
  }
  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL }, spacing: { after: 800 },
      children: [new TextRun({ text: config.subtitle, size: 24, color: CP.subtitleColor, font: { ascii: "Arial" } })],
    }));
  }
  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 }, border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 22, color: CP.metaColor, font: { ascii: "Arial" } })],
    }));
  }
  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: CP.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 16, color: CP.footerColor, font: { ascii: "Arial" } }),
      new TextRun({ text: "                                        " }),
      new TextRun({ text: config.footerRight || "", size: 16, color: CP.footerColor, font: { ascii: "Arial" } }),
    ],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({ height: { value: 16838, rule: "exact" }, children: [new TableCell({ shading: { type: ShadingType.CLEAR, fill: CP.bg }, borders: noBorders, children })] })],
  })];
}

// ─── Body helpers ───
function h1(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_1, spacing: { before: 360, after: 160, line: 312 },
    children: [new TextRun({ text, bold: true, size: 32, color: c(P.primary), font: { ascii: "Times New Roman" } })] });
}
function h2(text) {
  return new Paragraph({ heading: HeadingLevel.HEADING_2, spacing: { before: 280, after: 120, line: 312 },
    children: [new TextRun({ text, bold: true, size: 28, color: c(P.primary), font: { ascii: "Times New Roman" } })] });
}
function body(text) {
  return new Paragraph({ spacing: { after: 100, line: 312 }, indent: { firstLine: 480 },
    children: [new TextRun({ text, size: 24, color: c(P.body), font: { ascii: "Times New Roman" } })] });
}
function bodyNoIndent(text) {
  return new Paragraph({ spacing: { after: 100, line: 312 },
    children: [new TextRun({ text, size: 24, color: c(P.body), font: { ascii: "Times New Roman" } })] });
}
function mono(text) {
  return new Paragraph({ spacing: { after: 80, line: 312 }, indent: { left: 480 },
    children: [new TextRun({ text, size: 20, color: "2A4A5A", font: { ascii: "Courier New" } })] });
}
function caption(text) {
  return new Paragraph({ spacing: { before: 60, after: 160, line: 312 },
    children: [new TextRun({ text, size: 21, color: c(P.secondary), font: { ascii: "Times New Roman" }, italics: true })] });
}

// Zebra-stripe table builder
function zebraTable(headers, rows, colWidths) {
  const totalW = colWidths.reduce((a, b) => a + b, 0);
  const pctWidths = colWidths.map(w => (w / totalW * 100).toFixed(1) + '%');
  function cell(text, isHeader, idx, rowIdx) {
    return new TableCell({
      width: { size: parseFloat(pctWidths[idx]), type: WidthType.PERCENTAGE },
      shading: isHeader ? { type: ShadingType.CLEAR, fill: c(tablePalette.headerBg) }
        : rowIdx % 2 === 0 ? { type: ShadingType.CLEAR, fill: c(tablePalette.surface) } : { type: ShadingType.CLEAR, fill: "FFFFFF" },
      borders: {
        top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE },
        left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE },
      },
      margins: { top: 50, bottom: 50, left: 100, right: 100 },
      children: [new Paragraph({
        children: [new TextRun({ text, size: isHeader ? 20 : 20, bold: isHeader, color: isHeader ? c(tablePalette.headerText) : c(P.body), font: { ascii: "Calibri" } })],
      })],
    });
  }
  const headerRow = new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => cell(h, true, i, 0)) });
  const dataRows = rows.map((row, ri) => new TableRow({ cantSplit: true, children: row.map((val, ci) => cell(val, false, ci, ri)) }));
  // Add bottom border to last data row
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, rows: [headerRow, ...dataRows] });
}

// ─── Build document ───
async function main() {
  // Cover section
  const coverChildren = buildCoverR1({
    title: "Vaultwise Financial Dashboard",
    subtitle: "Project Implementation Document",
    englishLabel: "PROJECT IMPLEMENTATION",
    metaLines: ["Version 0.2.1  |  August 2026", "Next.js 16  |  React 19  |  Prisma 6  |  SQLite", "Full-Stack Financial Management System"],
    footerLeft: "Vaultwise",
    footerRight: "Confidential",
    palette: coverPalette,
  });

  // TOC section
  const tocChildren = [
    new Paragraph({ spacing: { before: 200, after: 200 }, children: [new TextRun({ text: "Table of Contents", size: 32, bold: true, color: c(P.primary), font: { ascii: "Times New Roman" } })] }),
    new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-3" }),
    new Paragraph({ spacing: { before: 200 },
      children: [new TextRun({ text: "Right-click the TOC above and select \"Update Field\" to refresh page numbers after opening in Word.", size: 20, color: "999999", italics: true, font: { ascii: "Calibri" } })] }),
    new Paragraph({ children: [new PageBreak()] }),
  ];

  // ─── Body content ───
  const bodyContent = [
    // 1. Executive Summary
    h1("1  Executive Summary"),
    body("Vaultwise is a full-stack financial management dashboard designed to provide individuals and small teams with a comprehensive platform for tracking income, expenses, transfers, budgets, and recurring financial obligations. The application is built on a modern technology stack comprising Next.js 16 with the App Router architecture, React 19 for the user interface layer, Prisma 6 as the object-relational mapping layer, and SQLite as the embedded database engine. The frontend leverages shadcn/ui components built on top of Radix UI primitives, styled with Tailwind CSS 4, and powered by Recharts for interactive data visualizations."),
    body("The initial development phase established the core dashboard with real-time KPI cards, cash flow charts, category breakdowns, a calendar view, and panels for budget tracking, recurring transactions, and notes. The subsequent development phase, documented in this report, focused on adding advanced editing capabilities across all major entities. Specifically, full CRUD (Create, Read, Update, Delete) operations were implemented for transactions, transfers, and accounts, along with batch selection and deletion for transactions. Cross-currency support was introduced for both accounts and transfers, utilizing static exchange rates with automatic conversion previews. Additionally, the category management system was extended with full edit and delete capabilities, including safety checks to prevent data integrity violations."),
    body("The production build compiles cleanly with zero errors across all 16 API routes and 19 custom Vaultwise components. This document serves as a comprehensive reference for the project architecture, data model, API design, component structure, and the advanced features implemented during the latest development iteration."),

    // 2. System Architecture
    h1("2  System Architecture"),
    h2("2.1  High-Level Architecture"),
    body("Vaultwise follows a monolithic full-stack architecture powered by Next.js 16, which provides both the server-side API layer and the client-side rendering engine within a single application. The system is structured around the Next.js App Router pattern, where each API endpoint is a server-side route handler file under the src/app/api/ directory, and the main user interface is a single-page client component (src/app/page.tsx) that fetches data from these endpoints on mount and after mutations."),
    body("The data access layer is mediated by Prisma ORM, which provides type-safe database queries against a SQLite database stored at db/custom.db. Prisma generates a fully-typed client at runtime, ensuring that all database operations are validated against the schema defined in prisma/schema.prisma. This eliminates an entire class of runtime type errors and provides auto-completion across the codebase. The Prisma client is instantiated as a singleton (src/lib/db.ts) to prevent connection pool exhaustion during development."),
    body("On the frontend, the application uses a component-based architecture with 19 specialized Vaultwise components organized by functional domain. State management follows React's built-in useState and useEffect hooks, with the parent page component (page.tsx) acting as the data orchestrator. After any mutation (create, update, delete), the parent triggers a shared onRefresh callback that re-fetches all data from the API, ensuring consistency across all panels without requiring a complex state management library."),
    h2("2.2  Component Hierarchy"),
    body("The page.tsx component serves as the root of the component tree. It defines a fetchAll() function that issues parallel GET requests to the summary, transactions, transfers, accounts, budgets, categories, recurring, and notes API endpoints. The resulting data is stored in individual useState hooks and passed down as props to each child component. When a child component performs a mutation, it calls the onRefresh prop, which triggers fetchAll() again, propagating fresh data to all siblings. This architecture is simple, predictable, and well-suited to the application's scale."),
    h2("2.3  Key Design Decisions"),
    zebraTable(
      ["Design Decision", "Rationale", "Impact"],
      [
        ["Atomic balance adjustment", "Prisma increment/decrement avoids race conditions vs. read-modify-write", "Thread-safe balance updates across concurrent requests"],
        ["Balance reversal pattern", "Edit/delete undoes old impact before applying new", "Guarantees balance integrity for all CRUD operations"],
        ["Server-side API routes", "Next.js route handlers encapsulate all business logic", "Clean separation of concerns; testable endpoints"],
        ["Full re-fetch after mutation", "onRefresh triggers fetchAll() instead of optimistic updates", "Simplifies state management; prevents stale data"],
        ["SQLite + Prisma", "Zero-config embedded database with type-safe ORM", "Fast local development; no external DB server required"],
      ],
      [2800, 3200, 3200],
    ),
    caption("Table 1: Key Architecture Design Decisions"),

    // 3. Data Model
    h1("3  Data Model"),
    h2("3.1  Schema Overview"),
    body("The Vaultwise data model consists of seven Prisma models that represent the core financial domain entities. The schema is designed to enforce referential integrity at the database level through Prisma's relation declarations, while remaining flexible enough to support multi-currency operations, recurring transactions, and cross-entity notes. Each model uses CUIDs as primary keys for globally unique identification, and timestamps (createdAt, updatedAt) are automatically managed by Prisma's built-in decorators."),
    h2("3.2  Model Reference"),
    zebraTable(
      ["Model", "Key Fields", "Relations"],
      [
        ["Account", "name, type, balance, currency, icon, color", "transactions, budgets, sentTransfers, receivedTransfers, recurringTransactions"],
        ["Category", "name, icon, color, type", "transactions, recurringTransactions"],
        ["Transaction", "amount, type, description, date, note, accountId, categoryId", "account, category"],
        ["Budget", "name, amount, spent, period, startDate, accountId", "account"],
        ["Transfer", "amount, description, date, note, fromAccountId, toAccountId", "fromAccount, toAccount"],
        ["RecurringTransaction", "description, amount, type, frequency, nextDate, endDate, isActive, accountId, categoryId", "account, category"],
        ["Note", "title, content, priority, reminderDate, linkedType, linkedId, isCompleted, tags", "Standalone (polymorphic links via linkedType/linkedId)"],
      ],
      [1800, 3800, 3600],
    ),
    caption("Table 2: Prisma Data Model Reference"),
    body("The Account model supports multi-currency operations through its currency field, which defaults to USD but can be set to any of 20 major world currencies. The Transaction model records individual financial events and links to both an Account and a Category, enabling filtered views and aggregated reporting. The Transfer model represents fund movements between two accounts and supports cross-currency conversions via a calculated convertedAmount field at the application layer. The RecurringTransaction model automates the scheduling of periodic transactions with configurable frequency, start dates, optional end dates, and an isActive toggle for pausing. The Note model uses a polymorphic linking pattern (linkedType/linkedId) to associate notes with any other entity without requiring explicit foreign key relations in the schema."),

    // 4. API Routes & Business Logic
    h1("4  API Routes & Business Logic"),
    h2("4.1  Route Inventory"),
    body("Vaultwise exposes 16 server-side API routes under the src/app/api/ directory. Each route file exports named handler functions corresponding to HTTP methods (GET, POST, PUT, DELETE). Next.js automatically maps these to the appropriate HTTP verbs based on the export names. All routes use Prisma for database access and return JSON responses. Error handling follows a consistent pattern: operations that fail due to referential constraints or invalid data return structured JSON error objects with descriptive messages, which the frontend displays as toast notifications via the sonner library."),
    zebraTable(
      ["Route Path", "Methods", "Domain", "Key Logic"],
      [
        ["/api/transactions", "GET, POST, PUT, DELETE", "Transaction CRUD", "Balance adj via increment/decrement; budget spent tracking; date filtering"],
        ["/api/transfers", "GET, POST, PUT, DELETE", "Transfer CRUD", "Bidirectional balance reversal; cross-currency convertedAmount"],
        ["/api/accounts", "GET, POST, PUT, DELETE", "Account CRUD", "Balance diff on edit; 5-model safety check on delete"],
        ["/api/categories", "GET, POST, PUT, DELETE", "Category CRUD", "Transaction count check on delete; default icon/color"],
        ["/api/budgets", "GET, POST, PUT, DELETE", "Budget CRUD", "Spent tracking via transaction triggers"],
        ["/api/recurring", "GET, POST, PUT, DELETE", "Recurring Txn", "Includes paused items (no isActive filter); frequency scheduling"],
        ["/api/notes", "GET, POST, PUT, DELETE", "Notes CRUD", "Polymorphic linking; priority sorting; completion toggle"],
        ["/api/summary", "GET", "Aggregation", "Total balance, income/expense, account count, recent transactions"],
        ["/api/export", "GET", "Data Export", "CSV generation with account/category name resolution"],
        ["/api/ai-assistant", "POST", "AI Features", "z-ai-web-dev-sdk integration for financial Q&A"],
        ["/api/insights", "GET", "Analytics", "Spending patterns, category trends, monthly comparisons"],
        ["/api/market-data", "GET", "Market Data", "Stock/crypto price feeds via z-ai-web-dev-sdk"],
        ["/api/financial-news", "GET", "News Feed", "Financial news aggregation via web search"],
        ["/api/web-scrape", "POST", "Web Scraping", "Content extraction from URLs"],
        ["/api/web-search", "POST", "Web Search", "Real-time web search via z-ai-web-dev-sdk"],
        ["/api/route.ts", "GET", "Root API", "Health check and API discovery endpoint"],
      ],
      [1600, 1800, 1400, 3400],
    ),
    caption("Table 3: Complete API Route Inventory"),
    h2("4.2  Balance Reversal Pattern"),
    body("The most critical business logic in Vaultwise is the balance reversal pattern used by both the transaction and transfer API routes. When a transaction is edited or deleted, the system must undo the financial impact of the original record before applying the new state. For example, when editing an income transaction, the system first decrements the account balance by the original amount (undoing the income), then increments it by the new amount (applying the updated income). This two-step approach ensures that account balances remain accurate regardless of how many edits or deletions occur over time."),
    body("The pattern is implemented using Prisma's atomic increment and decrement operations, which modify the balance field directly in the database without a separate read step. This eliminates race conditions that could occur if two concurrent requests read the same balance value and both apply adjustments based on the stale read. For transfers, the reversal is bidirectional: the system reverses both the debit from the source account and the credit to the destination account, then re-applies the new amounts. Cross-currency transfers additionally compute the convertedAmount using static exchange rates defined in the currency utility module (src/lib/currency.ts), which supports 20 major world currencies."),

    // 5. Frontend Components
    h1("5  Frontend Components"),
    h2("5.1  Component Architecture"),
    body("The Vaultwise frontend is composed of 19 custom React components organized under src/components/vaultwise/. Each component is a client-side React module (marked with the 'use client' directive) that receives data and callback props from the parent page.tsx. The components follow a consistent pattern: they maintain local UI state (such as dialog open/close flags, form field values, and selection sets), render shadcn/ui primitives for the user interface, and communicate mutations back to the parent via the shared onRefresh callback."),
    h2("5.2  Component Catalog"),
    zebraTable(
      ["Component", "Function", "Key UI Elements"],
      [
        ["transaction-list.tsx", "Transaction CRUD + batch ops", "DropdownMenu, AlertDialog, Checkbox, batch select/delete"],
        ["transfer-panel.tsx", "Transfer CRUD + cross-currency", "Currency conversion preview, Dual account selector, DropdownMenu"],
        ["accounts-panel.tsx", "Account CRUD + currency", "Icon picker, Color picker, Currency selector (20 currencies), DropdownMenu"],
        ["categories-manager.tsx", "Category CRUD", "Icon/color selectors, Type filter, Safety check on delete"],
        ["budget-tracker.tsx", "Budget progress tracking", "Progress bars, Spent/remaining display, Period filter"],
        ["recurring-panel.tsx", "Recurring transaction mgmt", "Pause/resume toggle, Frequency display, Next date preview"],
        ["notes-panel.tsx", "Notes with priorities", "Priority badges, Reminder dates, Completion checkbox"],
        ["kpi-cards.tsx", "Summary KPI display", "Total balance, Income, Expenses, Transaction count cards"],
        ["cashflow-chart.tsx", "Income/expense over time", "Recharts AreaChart, Date range filtering"],
        ["category-chart.tsx", "Spending by category", "Recharts PieChart, Percentage labels"],
        ["statistics-panel.tsx", "Statistical summaries", "Averages, Medians, Trends display"],
        ["calendar-view.tsx", "Transaction calendar", "Day cells with transaction dots, Month navigation"],
        ["import-export-dialog.tsx", "CSV import/export", "File upload, Format validation, Bulk operations"],
        ["ai-assistant-panel.tsx", "AI financial assistant", "Chat interface, Contextual suggestions"],
        ["financial-news-panel.tsx", "Financial news feed", "News cards, Source attribution"],
        ["insights-panel.tsx", "Spending insights", "Pattern analysis, Recommendations"],
        ["market-ticker.tsx", "Market data ticker", "Price feeds, Ticker animation"],
        ["web-import-dialog.tsx", "Web content import", "URL input, Content preview"],
      ],
      [2200, 2600, 3400],
    ),
    caption("Table 4: Vaultwise Component Catalog"),
    h2("5.3  Advanced UI Patterns"),
    body("Three advanced UI patterns deserve special mention. First, the batch selection mode in transaction-list.tsx uses a React Set<string> to track selected transaction IDs. When the user clicks a checkbox, the ID is added to or removed from the set. A 'Select All' checkbox toggles the entire filtered result set. The batch delete operation iterates over the selected IDs sequentially, calling DELETE on each one via the API and tracking success/failure counts to report partial results to the user via a toast notification."),
    body("Second, the DropdownMenu pattern is used consistently across transaction-list, transfer-panel, and accounts-panel to provide contextual actions (Edit, Delete, Copy, Add Note) for each row. This keeps the interface clean while making powerful operations accessible. Third, the edit dialogs in all three panels follow a shared pattern: a controlled form that pre-populates with the existing record's data, validates inputs on submit, and calls the appropriate PUT endpoint. The transfer edit dialog additionally displays a real-time currency conversion preview when the source and destination accounts use different currencies."),

    // 6. Advanced Features
    h1("6  Advanced Features Implementation"),
    h2("6.1  Transaction Edit/Delete with Balance Reversal"),
    body("The transaction editing system implements a full balance reversal pattern to maintain data integrity. When a transaction is edited, the API route (src/app/api/transactions/route.ts PUT handler) performs the following steps in a single database round-trip: first, it reverses the old transaction's financial impact by decrementing or incrementing the old account's balance depending on the original transaction type. If the account itself was changed during the edit, it reverses from the old account and applies the new impact to the new account. The same reversal logic applies to budget tracking: the old transaction's amount is subtracted from the old budget's spent total, and the new amount is added to the new budget's spent total."),
    body("Deletion follows a simpler version of the same pattern: the transaction's financial impact is reversed (income is subtracted, expenses are added back), and the budget spent total is decremented by the transaction amount. This ensures that deleting a transaction is always a safe, non-destructive operation from an accounting perspective. The frontend presents deletion via an AlertDialog that requires explicit user confirmation before proceeding."),
    h2("6.2  Cross-Currency Transfers"),
    body("The transfer system supports moving funds between accounts that use different currencies. The currency utility module (src/lib/currency.ts) defines a CURRENCY_LIST array containing 20 major world currencies (USD, EUR, GBP, JPY, CNY, AUD, CAD, CHF, INR, KRW, SGD, HKD, NOK, SEK, MXN, BRL, ZAR, NZD, THB, AED) along with static exchange rates relative to USD. When a transfer is created between accounts with different currencies, the system converts the source amount to the destination currency using these rates and stores the result in the application state."),
    body("The frontend provides a real-time conversion preview in the transfer creation and edit dialogs. As the user enters an amount and selects the destination account, the interface immediately displays the converted amount using the static exchange rates. The API route handles the bidirectional balance adjustment: it decrements the source account by the original amount in its currency and increments the destination account by the converted amount in its currency. During edits, the full reversal is performed on both sides before re-applying the updated amounts and conversion."),
    h2("6.3  Batch Operations"),
    body("The batch operations system allows users to select multiple transactions and perform bulk actions, currently limited to batch delete. The implementation uses a Set<string> data structure to store selected transaction IDs, which provides O(1) add/remove/has operations. The selection UI includes individual row checkboxes and a header-level 'Select All' toggle that selects or deselects all transactions in the current filtered view."),
    body("When the user initiates a batch delete, the system iterates over the selected IDs and issues sequential DELETE requests to the /api/transactions endpoint for each one. Each deletion triggers the balance reversal pattern on the server side. The frontend tracks the number of successful and failed deletions and reports the results via a sonner toast notification (for example, 'Deleted 8 of 10 transactions. 2 failed due to concurrent modifications.'). This sequential approach ensures that each deletion's balance impact is properly calculated based on the most current account state, avoiding the inconsistencies that could arise from parallel deletions."),

    // 7. Bug Fixes & Stability
    h1("7  Bug Fixes & Stability"),
    body("During the development process, eight critical bugs were identified, diagnosed, and resolved. These fixes were essential to achieving a stable, production-ready application. The following table documents each bug, its root cause, and the fix that was applied."),
    zebraTable(
      ["Bug", "Root Cause", "Fix Applied"],
      [
        ["Failed to parse URL on dev startup", "output: 'standalone' in next.config.ts conflicts with Next.js 16 dev mode", "Removed output: 'standalone' from next.config.ts"],
        ["useEffect is not defined (runtime)", "page.tsx used useState(() => fetchAll()) instead of useEffect", "Added useEffect import; changed to useEffect(() => fetchAll(), [fetchAll])"],
        ["Transfer edit always fails", "startEdit set toAccountId to empty string", "Added toAccountId to interface; set from t.toAccountId"],
        ["Category edit/delete returns 404", "categories/route.ts only had GET/POST handlers", "Added PUT and DELETE handlers with safety checks"],
        ["Paused recurring items invisible", "GET handler filtered where: { isActive: true }", "Removed the isActive filter from the GET query"],
        ["Notes and Recurring crash at runtime", "RecurringTransaction and Note models missing from schema.prisma", "Added both models to schema; ran prisma db push"],
        ["No currency selector for accounts", "AccountFormFields lacked currency input", "Added Select dropdown with 20 currencies"],
        ["Sandbox port 3000 unavailable", "Port 3000 occupied in sandbox environment", "Switched to port 3001; added allowedDevOrigins"],
      ],
      [2400, 3200, 3600],
    ),
    caption("Table 5: Bug Fix Registry"),
    body("The production build was verified using the 'npx next build' command, which compiled all 16 API routes and 19 components with zero TypeScript errors. Additionally, API endpoints were tested via curl to verify correct CRUD behavior, including the category POST-PUT-DELETE cycle and the empty-array responses for notes and recurring transactions."),

    // 8. Technology Stack
    h1("8  Technology Stack"),
    zebraTable(
      ["Layer", "Technology", "Version", "Purpose"],
      [
        ["Framework", "Next.js", "16.1.3", "Full-stack React framework with App Router"],
        ["UI Library", "React", "19.0.0", "Component-based UI rendering"],
        ["Language", "TypeScript", "5.x", "Static type checking"],
        ["ORM", "Prisma", "6.19.2", "Type-safe database access"],
        ["Database", "SQLite", "Embedded", "Zero-config local data storage"],
        ["Styling", "Tailwind CSS", "4.x", "Utility-first CSS framework"],
        ["UI Components", "shadcn/ui + Radix", "Latest", "Accessible, composable UI primitives"],
        ["Charts", "Recharts", "2.15.4", "Declarative chart components"],
        ["Notifications", "sonner", "2.0.6", "Toast notification system"],
        ["Date Utilities", "date-fns", "4.1.0", "Date formatting and manipulation"],
        ["Animation", "Framer Motion", "12.23.2", "Declarative animations"],
        ["State", "Zustand", "5.0.6", "Lightweight state management"],
        ["Build Tool", "Turbopack", "Built-in", "Fast bundler (Next.js 16 default)"],
        ["Runtime", "Bun", "Latest", "Fast JavaScript runtime and package manager"],
      ],
      [1600, 2000, 1400, 4200],
    ),
    caption("Table 6: Complete Technology Stack"),
    body("The application also depends on over 30 Radix UI primitive packages (react-dialog, react-dropdown-menu, react-alert-dialog, react-checkbox, react-select, react-tabs, react-tooltip, and others) that provide the accessible, unstyled foundation for the shadcn/ui component library. The z-ai-web-dev-sdk package provides integration with AI, web search, and web scraping capabilities for the intelligent features of the dashboard."),

    // 9. Deployment & Configuration
    h1("9  Deployment & Configuration"),
    h2("9.1  Next.js Configuration"),
    body("The next.config.ts file is configured for development and production stability. The allowedDevOrigins property is set to the specific preview domain and the .space-z.ai wildcard pattern to enable access from the sandbox preview URL. The output: 'standalone' option is deliberately omitted in development, as it causes a 'Failed to parse URL' error in Next.js 16's Turbopack-powered dev mode. The reactStrictMode flag is set to false to prevent double-rendering during development, which would otherwise trigger duplicate API calls and Prisma queries."),
    h2("9.2  Database Setup"),
    body("The database is initialized by running 'npx prisma db push --accept-data-loss' which synchronizes the Prisma schema with the SQLite database file at db/custom.db. This command creates or alters tables to match the schema without generating migration files, which is appropriate for a development-focused project. The Prisma client is regenerated after each schema change using 'npx prisma generate'. The database URL is configured via the DATABASE_URL environment variable, which points to the local SQLite file."),
    h2("9.3  Port and Access Configuration"),
    body("The development server runs on port 3001 (rather than the default port 3000) due to sandbox environment constraints. The production build is verified using 'npx next build' which compiles all routes and components with zero errors. The build output confirms all 16 API routes are properly registered as dynamic server-rendered endpoints. For production deployment, the application can be started with 'npx next start' after building, or deployed to platforms like Vercel with zero additional configuration."),
  ];

  // ─── Assemble document ───
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: { ascii: "Times New Roman" }, size: 24, color: c(P.body) },
          paragraph: { spacing: { line: 312 } },
        },
        heading1: {
          run: { font: { ascii: "Times New Roman" }, size: 32, bold: true, color: c(P.primary) },
          paragraph: { spacing: { before: 360, after: 160, line: 312 } },
        },
        heading2: {
          run: { font: { ascii: "Times New Roman" }, size: 28, bold: true, color: c(P.primary) },
          paragraph: { spacing: { before: 280, after: 120, line: 312 } },
        },
        heading3: {
          run: { font: { ascii: "Times New Roman" }, size: 24, bold: true, color: c(P.primary) },
          paragraph: { spacing: { before: 200, after: 100, line: 312 } },
        },
      },
    },
    sections: [
      // Section 1: Cover (no page number, margin 0)
      {
        properties: {
          page: { size: { width: 11906, height: 16838 }, margin: { top: 0, bottom: 0, left: 0, right: 0 } },
        },
        children: coverChildren,
      },
      // Section 2: TOC (Roman numerals)
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 }, pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
        },
        footers: {
          default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: c(P.secondary) })] })] }),
        },
        children: tocChildren,
      },
      // Section 3: Body (Arabic numerals, reset to 1)
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: { width: 11906, height: 16838 }, margin: { top: 1440, bottom: 1440, left: 1701, right: 1417 }, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
        },
        headers: {
          default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ text: "Vaultwise  |  Project Implementation", size: 16, color: c(P.secondary), font: { ascii: "Calibri" } })] })] }),
        },
        footers: {
          default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18, color: c(P.secondary) })] })] }),
        },
        children: bodyContent,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  const outPath = "/home/z/my-project/download/Vaultwise_Project_Implementation.docx";
  fs.writeFileSync(outPath, buffer);
  console.log("Document saved to: " + outPath);
}

main().catch(console.error);
