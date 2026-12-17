export type PortalId = "public" | "customer" | "factory" | "saas" | "su";

export type PortalAvailability = "active" | "unavailable";

export interface PortalDefinition {
  id: PortalId;
  name: string;
  routePrefix: "/" | "/customer" | "/factory" | "/saas" | "/su";
  domain: "manufacturing_commerce" | "saas" | "platform";
  availability: PortalAvailability;
  unavailableReason?: string;
  description: string;
}

export const PORTALS: Record<PortalId, PortalDefinition> = {
  public: {
    id: "public",
    name: "Public Corporate Website",
    routePrefix: "/",
    domain: "platform",
    availability: "active",
    description:
      "Public corporate website for Packntry manufacturing, product catalogue, enquiries, and Mera Vyapar information.",
  },
  customer: {
    id: "customer",
    name: "Customer Portal",
    routePrefix: "/customer",
    domain: "manufacturing_commerce",
    availability: "unavailable",
    unavailableReason:
      "Authentication, authorization, and customer data persistence are scheduled for Phases 02-03 and Phase 17.",
    description:
      "B2B and B2C customer portal for enquiries, quotations, orders, invoices, payments, and delivery tracking.",
  },
  factory: {
    id: "factory",
    name: "Factory and Owner Portal",
    routePrefix: "/factory",
    domain: "manufacturing_commerce",
    availability: "unavailable",
    unavailableReason:
      "Authentication, permission-based access control, and factory ERP modules are scheduled for Phases 02-03 and Phase 07+.",
    description:
      "Unified permission-based portal for factory operations, inventory, manufacturing, quality, sales, and finance.",
  },
  saas: {
    id: "saas",
    name: "SaaS Management Portal",
    routePrefix: "/saas",
    domain: "saas",
    availability: "unavailable",
    unavailableReason:
      "SaaS subscription management, workspace provisioning, and authentication are scheduled for Phases 02-03 and Phase 16.",
    description:
      "Subscription, plan, billing, and entitlement management portal for Packntry software products including Mera Vyapar.",
  },
  su: {
    id: "su",
    name: "Super Admin Portal",
    routePrefix: "/su",
    domain: "platform",
    availability: "unavailable",
    unavailableReason:
      "Platform administration, RBAC, and audit logging are scheduled for Phases 02-03 and Phase 06.",
    description:
      "Central platform administration for users, roles, permissions, CMS, SaaS configuration, and security monitoring.",
  },
} as const;

export const PORTAL_LIST: readonly PortalDefinition[] = Object.values(PORTALS);
