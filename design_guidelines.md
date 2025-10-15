# RESNOVA Platform Design Guidelines

## Design Approach: Professional B2B SaaS System

**Selected Framework:** Material Design 3 principles adapted for B2B enterprise use
**Rationale:** Information-dense application requiring clear hierarchy, robust form patterns, and data visualization capabilities while maintaining professional aesthetics aligned with RESNOVA's brand identity.

---

## Core Brand Colors

### Primary Palette (Light & Dark Modes)
- **Navy Blue (Primary):** 220 85% 25% - Main brand color from logo, used for headers, primary CTAs, active states
- **Navy Blue Light:** 220 75% 35% - Hover states, secondary elements
- **Navy Blue Dark:** 220 90% 15% - Dark mode backgrounds, deep accents

### Accent & Status Colors
- **Gold Accent:** 45 95% 55% - Sparingly used for important badges, premium features, score indicators
- **Success Green:** 142 70% 45% - Completed status, positive indicators
- **Warning Orange:** 35 90% 55% - In-progress status, attention needed
- **Info Blue:** 210 85% 55% - Acceptance/pending status, informational elements
- **Error Red:** 0 75% 50% - Urgent items, validation errors

### Neutrals
- **Light Mode Background:** 220 15% 97%
- **Light Mode Surface:** 0 0% 100%
- **Dark Mode Background:** 220 20% 8%
- **Dark Mode Surface:** 220 18% 12%
- **Text Primary:** 220 20% 15% (light) / 220 10% 95% (dark)
- **Text Secondary:** 220 15% 40% (light) / 220 10% 70% (dark)
- **Borders:** 220 12% 88% (light) / 220 15% 20% (dark)

---

## Typography

**Font Stack:** 
- **Primary:** Inter (via Google Fonts) - Clean, professional, excellent readability at all sizes
- **Monospace:** JetBrains Mono - For contract numbers, IDs, technical data

**Type Scale:**
- Display (Headings): 2.5rem (40px) font-bold
- H1 (Page Titles): 2rem (32px) font-semibold
- H2 (Section Headers): 1.5rem (24px) font-semibold
- H3 (Card Headers): 1.25rem (20px) font-medium
- Body Large: 1rem (16px) font-normal
- Body: 0.875rem (14px) font-normal
- Small/Caption: 0.75rem (12px) font-normal
- Tiny/Labels: 0.6875rem (11px) font-medium uppercase tracking-wide

---

## Layout System

**Spacing Units:** Consistent use of Tailwind's 4, 6, 8, 12, 16, 20, 24 spacing scale
- Component padding: p-6 or p-8
- Section margins: mb-8 or mb-12
- Card spacing: gap-6
- Form field spacing: space-y-4

**Grid Structure:**
- **Dashboard:** 12-column grid with sidebar (256px fixed) + main content area
- **Kanban Columns:** 3-column equal width layout (grid-cols-3)
- **Forms:** 2-column layout on desktop (grid-cols-2), single column on mobile
- **Data Tables:** Full-width responsive with horizontal scroll on mobile
- **Container Max Width:** max-w-7xl (1280px) for main content areas

---

## Component Library

### Navigation & Shell
**Top Navigation Bar:**
- Height: h-16 (64px)
- Background: Navy Blue primary with slight transparency
- Contains: RESNOVA logo (left), user profile/logout (right)
- Fixed position with subtle shadow

**Sidebar (Internal Users Only):**
- Width: 256px fixed, collapsible on mobile
- Background: Dark mode surface color
- Navigation items with icons (from Heroicons)
- Active state: Gold accent left border + lighter background

### Kanban Board
**Column Structure:**
- Equal width columns with subtle rounded borders
- Column headers with status icons and count badges
- Background colors matching status (info blue, warning orange, success green) at 10% opacity
- Minimum height to prevent empty column collapse

**Kanban Cards:**
- White/dark surface with rounded-lg corners
- Padding: p-4 or p-6
- Subtle shadow (shadow-md) with hover lift effect (shadow-lg)
- Top accent border (4px) matching status color
- Draggable appearance with subtle grab cursor

**Card Content Layout:**
- Contract number in monospace font (prominent)
- Società/Richiedente in secondary text
- Date with calendar icon
- Action buttons (View, Move, Delete) appear on hover
- Status badge in top-right corner

### Forms & Inputs

**Form Container:**
- White/dark surface cards with p-8 padding
- Rounded-xl corners with shadow-lg
- Organized in logical sections with dividers

**Input Fields:**
- Height: h-12 for consistency
- Border: 2px solid with focus ring (navy blue)
- Rounded-lg corners
- Placeholder text in muted color
- Labels: font-medium text-sm mb-2
- Required fields marked with red asterisk

**Special Input Types:**
- **Date Picker:** Calendar icon, formatted display
- **File Upload:** Drag-and-drop zone with file type icons, preview thumbnails
- **Select Dropdowns:** Chevron icon, smooth animation
- **Checkbox Groups:** For documentation selection, neat vertical stack with spacing

**Form Actions:**
- Primary button (Navy blue): "Invia Richiesta"
- Secondary button (outline): "Salva Bozza"
- Tertiary/text button: "Annulla"
- Buttons aligned right, primary action rightmost

### Data Tables
**Table Structure:**
- Sticky header row with Navy background
- Alternating row backgrounds (subtle zebra striping)
- Row hover state with slight background change
- Borders: minimal, focus on horizontal dividers

**Table Cells:**
- Padding: px-6 py-4
- Text alignment: left for text, right for numbers
- Monospace for IDs/contract numbers
- Status badges for current phase

### Filters & Search
**Filter Bar:**
- Sticky below top nav
- Background: Surface color with bottom border
- Inline filter chips with icons
- Clear all filters button (text style)
- Search input with magnifying glass icon (left aligned)

**Filter Inputs:**
- Date range picker (from/to)
- Multi-select dropdowns for Società, Richiedente
- Contract number search (autocomplete)

### Buttons & CTAs
**Primary Button:**
- Background: Navy Blue
- Text: White
- Padding: px-6 py-3
- Rounded-lg with font-medium
- Hover: Slightly lighter navy with smooth transition

**Secondary Button:**
- Border: 2px Navy Blue
- Text: Navy Blue
- Background: Transparent
- Same padding as primary
- Hover: Light navy background

**Icon Buttons:**
- Circular (rounded-full) or square (rounded-md)
- Size: w-10 h-10 for standard, w-8 h-8 for compact
- Ghost style with hover background

### Badges & Labels
**Status Badges:**
- Pill shape (rounded-full)
- Small padding: px-3 py-1
- Font: text-xs font-semibold
- Color-coded: Blue (Accettazione), Orange (In Lavorazione), Green (Completata)

**Count Badges:**
- Small circular badges (w-6 h-6)
- Absolute positioned on icons
- Navy background with white text

### Modals & Overlays
**Modal Container:**
- Centered overlay with backdrop blur
- Max width: max-w-2xl for forms, max-w-4xl for PDF preview
- White/dark surface with rounded-xl
- Close button (X icon) in top-right
- Padding: p-8

**Notification Toasts:**
- Fixed top-right position
- Auto-dismiss after 5 seconds
- Color-coded by type (success, error, info)
- Slide-in animation from right

### PDF Preview
**Viewer Container:**
- Full modal overlay for large preview
- Toolbar with zoom, download, print controls
- Page navigation for multi-page documents
- Background: Neutral gray to distinguish from PDF white

---

## Animations & Interactions

**Transitions:** Use sparingly, duration-200 to duration-300
- Button hover states
- Card elevation changes
- Dropdown/modal appearances
- Form field focus states

**No Elaborate Animations:** This is a professional tool - avoid playful or distracting motion

---

## Accessibility & Responsiveness

**Dark Mode:** Full support with consistent implementation across all components, forms, and tables
**Focus States:** Clear 3px focus rings using navy blue with offset
**Keyboard Navigation:** Full support for all interactive elements
**Color Contrast:** WCAG AA minimum for all text/background combinations

**Breakpoints:**
- Mobile: < 640px (stack columns, sidebar becomes drawer)
- Tablet: 640px - 1024px (2-column layouts)
- Desktop: > 1024px (full 3-column Kanban, 12-col grid)

---

## Images & Iconography

**Icons:** Heroicons (outline style for most UI, solid for filled states)
**Logo:** RESNOVA logo prominently displayed in top navigation (height: h-8)
**No Hero Images:** This is a utility application - focus on functional design
**Document Icons:** File type indicators for uploaded documentation (PDF, Excel, etc.)
**Empty States:** Simple illustrations or icons with helpful messaging when columns/tables are empty

---

## Role-Specific Views

**Internal Users:**
- Full navigation sidebar
- All Kanban columns visible
- Full CRUD capabilities on perizie
- Access to filters and data extraction

**Clients (Limited Access):**
- Simplified top navigation only
- Cannot see "Accettazione" column (only In Lavorazione, Completata)
- Can only create new requests and view their own perizie
- Cannot modify or delete existing perizie
- View-only access to completed PDF reports