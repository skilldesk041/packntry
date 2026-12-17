"use client";

import { useState } from "react";
import { DataTable, type DataTableColumn } from "@/components/data-display/DataTable";
import { Pagination } from "@/components/data-display/Pagination";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input, PasswordInput, SearchInput, Select, Switch } from "@/components/forms/Input";
import { NumberInput } from "@/components/forms/NumberInput";
import { PublicLayout } from "@/components/layout/PublicLayout";
import { Breadcrumbs, Tabs } from "@/components/navigation/Navigation";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { ConfirmationDialog } from "@/components/ui/Dialog";
import { StatusBadge } from "@/components/ui/StatusBadge";

interface DemoRow {
  id: string;
  code: string;
  label: string;
  status: "active" | "pending" | "completed";
}

const DEMO_COLUMNS: DataTableColumn<DemoRow>[] = [
  { id: "code", header: "Code", cell: (r) => <span className="font-mono text-xs">{r.code}</span> },
  { id: "label", header: "Component Demo Item", cell: (r) => r.label },
  { id: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
];

export function ShowcaseClient() {
  const [numericVal, setNumericVal] = useState("");
  const [searchVal, setSearchVal] = useState("");
  const [switchVal, setSwitchVal] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-[var(--public-max-width)] space-y-8 px-4 py-8 sm:px-6">
        <div className="space-y-2">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Dev Component Showcase" }]}
          />
          <h1 className="text-3xl font-bold text-foreground">
            Packntry Design System Showcase (Development Only)
          </h1>
          <InlineAlert variant="info" title="Development Verification Only">
            This route is disabled in production (`NODE_ENV=production` returns 404). All items
            below are component demonstrations, not business records.
          </InlineAlert>
        </div>

        <Tabs
          items={[
            {
              id: "controls",
              label: "Buttons & Forms",
              content: (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Button System</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                      <Button variant="primary">Primary</Button>
                      <Button variant="secondary">Secondary</Button>
                      <Button variant="outline">Outline</Button>
                      <Button variant="ghost">Ghost</Button>
                      <Button variant="destructive" onClick={() => setDialogOpen(true)}>
                        Open Confirm Dialog
                      </Button>
                      <Button variant="primary" loading>
                        Loading
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Form &amp; Numeric Inputs</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <FormField label="Text Input" description="Standard 40px form input">
                        {(props) => <Input {...props} placeholder="Enter value" />}
                      </FormField>
                      <FormField label="Numeric Input (Empty vs Zero)">
                        {(props) => (
                          <NumberInput
                            {...props}
                            value={numericVal}
                            onValueChange={setNumericVal}
                            placeholder="Empty allowed"
                          />
                        )}
                      </FormField>
                      <FormField label="Password Input">
                        {(props) => (
                          <PasswordInput {...props} placeholder="Minimum 10 characters" />
                        )}
                      </FormField>
                      <FormField label="Search Input">
                        {(props) => (
                          <SearchInput
                            {...props}
                            value={searchVal}
                            onChange={(e) => setSearchVal(e.target.value)}
                            onClear={() => setSearchVal("")}
                            placeholder="Search..."
                          />
                        )}
                      </FormField>
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium">Toggle Switch</span>
                        <Switch
                          checked={switchVal}
                          onCheckedChange={setSwitchVal}
                          label="Demo switch"
                        />
                      </div>
                      <Select aria-label="Demo select" defaultValue="opt1">
                        <option value="opt1">Option 1</option>
                        <option value="opt2">Option 2</option>
                      </Select>
                    </CardContent>
                  </Card>
                </div>
              ),
            },
            {
              id: "data",
              label: "Tables, Cards & Badges",
              content: (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <StatCard
                      label="Empty Metric"
                      value={null}
                      supportingText="Null-safe display"
                    />
                    <StatCard label="Loading Metric" loading />
                    <StatCard label="Unavailable Metric" unavailable />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status="active" />
                    <StatusBadge status="pending" />
                    <StatusBadge status="processing" />
                    <StatusBadge status="rejected" />
                    <StatusBadge status="inactive" />
                  </div>
                  <DataTable
                    columns={DEMO_COLUMNS}
                    data={[]}
                    getRowId={(r) => r.id}
                    emptyTitle="Genuine Empty State"
                    emptyDescription="No records exist in this demonstration table."
                    footer={
                      <Pagination
                        page={page}
                        pageSize={pageSize}
                        hasNextPage={false}
                        totalItems={0}
                        onPageChange={setPage}
                        onPageSizeChange={setPageSize}
                      />
                    }
                  />
                </div>
              ),
            },
          ]}
        />

        <ConfirmationDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onConfirm={() => setDialogOpen(false)}
          title="Confirm Component Action"
          description="Demonstrates accessible Escape-key, focus management, and destructive action confirmation."
          destructive
          confirmLabel="Confirm"
        />
      </div>
    </PublicLayout>
  );
}
