import type { PortalId } from "@/config/portals";

export interface NavItemConfig {
  id: string;
  label: string;
  href: string;
  iconName:
    | "layout-dashboard"
    | "package"
    | "users"
    | "factory"
    | "shield"
    | "credit-card"
    | "home"
    | "layers";
  requiredPermission?: string;
}

export interface NavGroupConfig {
  id: string;
  label: string;
  items: NavItemConfig[];
}

export const PORTAL_NAVIGATION: Record<PortalId, NavGroupConfig[]> = {
  public: [
    {
      id: "public-main",
      label: "Packntry",
      items: [{ id: "home", label: "Home", href: "/", iconName: "home" }],
    },
  ],
  customer: [
    {
      id: "customer-main",
      label: "Main",
      items: [
        {
          id: "customer-overview",
          label: "Overview",
          href: "/customer",
          iconName: "layout-dashboard",
        },
        {
          id: "customer-products",
          label: "Browse Products",
          href: "/customer/products",
          iconName: "package",
        },
        {
          id: "customer-categories",
          label: "Categories",
          href: "/customer/categories",
          iconName: "layers",
        },
        {
          id: "customer-orders",
          label: "My Orders",
          href: "/customer/orders",
          iconName: "package",
        },
        {
          id: "customer-track",
          label: "Track Orders",
          href: "/customer/track",
          iconName: "layers",
        },
      ],
    },
    {
      id: "customer-shopping",
      label: "Shopping",
      items: [
        {
          id: "customer-cart",
          label: "Shopping Cart",
          href: "/customer/cart",
          iconName: "credit-card",
        },
        {
          id: "customer-wishlist",
          label: "Wishlist",
          href: "/customer/wishlist",
          iconName: "package",
        },
        {
          id: "customer-enquiries",
          label: "Bulk Order Requests",
          href: "/customer/enquiries",
          iconName: "users",
        },
      ],
    },
    {
      id: "customer-payments",
      label: "Payments & Documents",
      items: [
        {
          id: "customer-payments-history",
          label: "Payment History",
          href: "/customer/payments",
          iconName: "credit-card",
        },
        {
          id: "customer-invoices",
          label: "Invoices",
          href: "/customer/invoices",
          iconName: "layers",
        },
        {
          id: "customer-returns",
          label: "Returns & Refunds",
          href: "/customer/returns",
          iconName: "shield",
        },
      ],
    },
    {
      id: "customer-account",
      label: "Account",
      items: [
        {
          id: "customer-profile",
          label: "My Profile",
          href: "/customer/profile",
          iconName: "users",
        },
        {
          id: "customer-addresses",
          label: "Saved Addresses",
          href: "/customer/addresses",
          iconName: "home",
        },
        {
          id: "customer-notifications",
          label: "Notifications",
          href: "/customer/notifications",
          iconName: "shield",
        },
      ],
    },
    {
      id: "customer-support",
      label: "Support",
      items: [
        {
          id: "customer-support-tickets",
          label: "Support Tickets",
          href: "/customer/support",
          iconName: "shield",
        },
      ],
    },
  ],
  factory: [
    {
      id: "factory-workspace",
      label: "Workspace",
      items: [
        {
          id: "factory-overview",
          label: "Overview",
          href: "/factory",
          iconName: "layout-dashboard",
        },
        {
          id: "factory-employees",
          label: "Employees",
          href: "/factory/employees",
          iconName: "users",
        },
        {
          id: "factory-departments",
          label: "Departments",
          href: "/factory/departments",
          iconName: "layers",
        },
        {
          id: "factory-roles",
          label: "Roles & Permissions",
          href: "/factory/roles",
          iconName: "shield",
        },
        {
          id: "factory-approvals",
          label: "Approvals",
          href: "/factory/approvals",
          iconName: "factory",
        },
      ],
    },
    {
      id: "factory-operations",
      label: "Operations",
      items: [
        {
          id: "factory-products",
          label: "Products",
          href: "/factory/products",
          iconName: "package",
        },
        {
          id: "factory-customers",
          label: "Customers",
          href: "/factory/customers",
          iconName: "users",
        },
        {
          id: "factory-crm",
          label: "CRM & Leads",
          href: "/factory/crm",
          iconName: "layers",
        },
        {
          id: "factory-purchase",
          label: "Purchase",
          href: "/factory/purchase",
          iconName: "package",
        },
        {
          id: "factory-inventory",
          label: "Inventory",
          href: "/factory/inventory",
          iconName: "layers",
        },
        {
          id: "factory-manufacturing",
          label: "Manufacturing",
          href: "/factory/manufacturing",
          iconName: "factory",
        },
        {
          id: "factory-warehouse",
          label: "Warehouse & Fulfillment",
          href: "/factory/warehouse",
          iconName: "package",
        },
        {
          id: "factory-logistics",
          label: "Shipping & Logistics",
          href: "/factory/logistics",
          iconName: "package",
        },
        {
          id: "factory-accounts",
          label: "Accounts & Finance",
          href: "/factory/accounts",
          iconName: "credit-card",
        },
      ],
    },
    {
      id: "factory-system",
      label: "System & Profile",
      items: [
        {
          id: "factory-activity",
          label: "Activity History",
          href: "/factory/activity",
          iconName: "shield",
        },
        {
          id: "factory-settings",
          label: "Factory Settings",
          href: "/factory/settings",
          iconName: "layers",
        },
        {
          id: "factory-profile",
          label: "My Profile",
          href: "/factory/profile",
          iconName: "users",
        },
      ],
    },
  ],
  saas: [
    {
      id: "saas-main",
      label: "SaaS Management",
      items: [{ id: "saas-overview", label: "Overview", href: "/saas", iconName: "credit-card" }],
    },
  ],
  su: [
    {
      id: "su-platform",
      label: "Platform",
      items: [
        { id: "su-overview", label: "Overview", href: "/su", iconName: "layout-dashboard" },
        { id: "su-users", label: "Users", href: "/su/users", iconName: "users" },
        { id: "su-admins", label: "Administrators", href: "/su/admins", iconName: "shield" },
        { id: "su-roles", label: "Roles & Permissions", href: "/su/roles", iconName: "layers" },
        {
          id: "su-organizations",
          label: "Organizations",
          href: "/su/organizations",
          iconName: "factory",
        },
      ],
    },
    {
      id: "su-business-content",
      label: "Business & Content",
      items: [
        { id: "su-website", label: "Website CMS", href: "/su/website", iconName: "home" },
        { id: "su-media", label: "Media Library", href: "/su/media", iconName: "layers" },
        {
          id: "su-products",
          label: "Product Publications",
          href: "/su/products",
          iconName: "package",
        },
        {
          id: "su-enquiries",
          label: "Business Enquiries",
          href: "/su/enquiries",
          iconName: "users",
        },
        {
          id: "su-distributors",
          label: "Distributor Applications",
          href: "/su/distributors",
          iconName: "users",
        },
      ],
    },
    {
      id: "su-software",
      label: "Software",
      items: [
        { id: "su-software", label: "Software Products", href: "/su/software", iconName: "layers" },
        { id: "su-plans", label: "Plans", href: "/su/plans", iconName: "credit-card" },
        { id: "su-coupons", label: "Coupons", href: "/su/coupons", iconName: "credit-card" },
        {
          id: "su-subscriptions",
          label: "Subscriptions",
          href: "/su/subscriptions",
          iconName: "credit-card",
        },
        { id: "su-payments", label: "Payments", href: "/su/payments", iconName: "credit-card" },
      ],
    },
    {
      id: "su-system",
      label: "System",
      items: [
        {
          id: "su-integrations",
          label: "Integrations",
          href: "/su/integrations",
          iconName: "layers",
        },
        { id: "su-audit-logs", label: "Audit Logs", href: "/su/audit-logs", iconName: "shield" },
        { id: "su-security", label: "Security Center", href: "/su/security", iconName: "shield" },
        {
          id: "su-system-health",
          label: "System Health",
          href: "/su/system-health",
          iconName: "layout-dashboard",
        },
        { id: "su-settings", label: "Settings", href: "/su/settings", iconName: "layers" },
      ],
    },
  ],
};
