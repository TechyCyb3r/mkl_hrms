"use client";

import { ReactNode, useMemo, useState } from "react";
import Link from "next/link";
import { Folder, Search, UserRound, ArrowUpRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export interface EmployeeFolderPerson {
  _id: string;
  employeeId: string;
  designation?: string;
  userId?: { _id?: string; firstName?: string; lastName?: string; email?: string } | null;
}

interface EmployeeRecordFoldersProps<T> {
  employees: EmployeeFolderPerson[];
  records: T[];
  getEmployeeId: (record: T) => string | undefined;
  getRecordSearchText: (record: T) => string;
  renderRecord: (record: T) => ReactNode;
  recordLabel: string;
  emptyRecordText?: string;
}

export function EmployeeRecordFolders<T>({
  employees,
  records,
  getEmployeeId,
  getRecordSearchText,
  recordLabel,
}: EmployeeRecordFoldersProps<T>) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const folders = useMemo(() => employees.map((employee) => {
    const employeeRecords = records.filter((record) => getEmployeeId(record) === employee._id);
    const name = `${employee.userId?.firstName || ""} ${employee.userId?.lastName || ""}`.trim() || employee.employeeId;
    const personText = `${name} ${employee.employeeId} ${employee.userId?.email || ""} ${employee.designation || ""}`.toLowerCase();
    const matchedRecords = normalizedSearch
      ? employeeRecords.filter((record) => getRecordSearchText(record).toLowerCase().includes(normalizedSearch))
      : employeeRecords;
    if (normalizedSearch && !personText.includes(normalizedSearch) && !matchedRecords.length) return null;
    return { employee, employeeRecords: normalizedSearch && !personText.includes(normalizedSearch) ? matchedRecords : employeeRecords, name };
  }).filter((folder): folder is NonNullable<typeof folder> => folder !== null), [employees, records, getEmployeeId, getRecordSearchText, normalizedSearch]);

  return <div className="space-y-3">
    <div className="relative max-w-md"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search employees or ${recordLabel.toLowerCase()}...`}/></div>
    {folders.map(({ employee, employeeRecords, name }) => {
      return <section key={employee._id} className="overflow-hidden rounded-xl border bg-white">
        <Link href={`/dashboard/employee-file/${employee._id}?module=${encodeURIComponent(recordLabel.toLowerCase())}`} className="flex w-full items-center gap-3 p-4 text-left transition-colors hover:bg-muted/40">
          <Folder className="size-5 shrink-0 text-primary"/>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><UserRound className="size-4"/></span>
          <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{name}</span><span className="block truncate text-xs text-muted-foreground">{employee.employeeId}{employee.designation ? ` · ${employee.designation}` : ""}</span></span>
          <Badge variant="secondary">{employeeRecords.length} {recordLabel}</Badge>
          <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      </section>;
    })}
    {!folders.length && <p className="py-8 text-center text-sm text-muted-foreground">No matching employees or records found.</p>}
  </div>;
}
