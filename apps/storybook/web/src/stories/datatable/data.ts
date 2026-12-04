import type { ColumnDef } from "@ryangreenup/zag-framework-adapter-datatable";

interface Employee {
  city: string;
  department: string;
  id: number;
  name: string;
  salary: number;
  started: string;
}

const FIRST_NAMES = [
  "Ada",
  "Alan",
  "Grace",
  "Linus",
  "Margaret",
  "Dennis",
  "Barbara",
  "Ken",
  "Radia",
  "Edsger",
];
const LAST_NAMES = [
  "Lovelace",
  "Turing",
  "Hopper",
  "Torvalds",
  "Hamilton",
  "Ritchie",
  "Liskov",
  "Thompson",
  "Perlman",
  "Dijkstra",
  "Knuth",
];
const DEPARTMENTS = [
  "Design",
  "Engineering",
  "Finance",
  "Legal",
  "Operations",
  "Sales",
  "Support",
];
const CITIES = ["Auckland", "Berlin", "Lima", "Melbourne", "Oslo", "Toronto"];

const ROW_COUNT = 10_000;
const BASE_SALARY = 52_000;
const SALARY_STEP = 137;
const SALARY_SPREAD = 900;
const FIRST_YEAR = 2010;
const YEARS = 16;
const MONTHS = 12;
const FEW_ROWS = 200;
// Coprime strides, so the columns do not repeat in step with each other
const CITY_STRIDE = 5;
const DEPARTMENT_STRIDE = 3;
const LAST_NAME_STRIDE = 7;
const CENTS = 100;

const pick = (values: readonly string[], index: number): string =>
  values[index % values.length] ?? "";

const twoDigits = (value: number): string => String(value).padStart(2, "0");

// Built from the index alone, so every load shows the same rows
const makeEmployee = (index: number): Employee => ({
  city: pick(CITIES, index * CITY_STRIDE),
  department: pick(DEPARTMENTS, index * DEPARTMENT_STRIDE),
  id: index + 1,
  name: `${pick(FIRST_NAMES, index)} ${pick(LAST_NAMES, index * LAST_NAME_STRIDE)}`,
  salary: BASE_SALARY + ((index * SALARY_STEP) % SALARY_SPREAD) * CENTS,
  started: `${FIRST_YEAR + (index % YEARS)}-${twoDigits((index % MONTHS) + 1)}-01`,
});

const EMPLOYEES: Employee[] = Array.from(
  { length: ROW_COUNT },
  (_unused, index) => makeEmployee(index),
);
const FEW_EMPLOYEES = EMPLOYEES.slice(0, FEW_ROWS);

const currency = new Intl.NumberFormat("en-AU", {
  currency: "AUD",
  maximumFractionDigits: 0,
  style: "currency",
});

const COLUMNS: ColumnDef<Employee>[] = [
  {
    accessorKey: "id",
    header: "Id",
    meta: { cssWidth: "7rem", filterVariant: "range" },
  },
  {
    accessorKey: "name",
    header: "Name",
    meta: { filterVariant: "text" },
    size: 300,
  },
  { accessorKey: "department", header: "Department" },
  { accessorKey: "city", header: "City" },
  {
    accessorKey: "salary",
    cell: (info) => currency.format(info.row.original.salary),
    header: "Salary",
    meta: { filterVariant: "range" },
  },
  {
    accessorKey: "started",
    header: "Started",
    meta: { filterVariant: "text" },
  },
];

export { COLUMNS, EMPLOYEES, FEW_EMPLOYEES, type Employee };
