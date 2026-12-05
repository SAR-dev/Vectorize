import { AppError } from "./errors";

export type Role = "viewer" | "editor" | "admin";
export type ResourceKind = "project" | "space";

export type Action =
  | "view"
  | "create_content"
  | "edit_content"
  | "move_content"
  | "delete_content"
  | "comment"
  | "delete_own_comment"
  | "delete_any_comment"
  | "log_time"
  | "delete_any_worklog"
  | "manage_workflow"
  | "manage_automation"
  | "manage_webhooks"
  | "manage_permissions"
  | "manage_issue_security"
  | "set_issue_security"
  | "manage_labels"
  | "manage_fields"
  | "manage_issue_types"
  | "manage_board"
  | "manage_members"
  | "manage_access"
  | "archive"
  | "permanent_delete"
  | "restore";

export type ResourceContext = {
  kind: ResourceKind;
  exists: boolean;
  archived: boolean;
  defaultRole: Role | null;
  membershipRole?: Role | null;
  groupRoles?: Array<Role | null>;
  permissionScheme?: Record<string, Role[]>;
  extraPermissions?: string[];
  instanceAdmin?: boolean;
};

const roleRank: Record<Role, number> = {
  viewer: 1,
  editor: 2,
  admin: 3,
};

const editorActions = new Set<Action>([
  "view",
  "create_content",
  "edit_content",
  "move_content",
  "delete_content",
  "comment",
  "delete_own_comment",
  "log_time",
]);

const adminActions = new Set<Action>([
  "view",
  "create_content",
  "edit_content",
  "move_content",
  "delete_content",
  "comment",
  "delete_own_comment",
  "delete_any_comment",
  "log_time",
  "delete_any_worklog",
  "manage_workflow",
  "manage_automation",
  "manage_webhooks",
  "manage_permissions",
  "manage_issue_security",
  "set_issue_security",
  "manage_labels",
  "manage_fields",
  "manage_issue_types",
  "manage_board",
  "manage_members",
  "manage_access",
  "archive",
  "permanent_delete",
  "restore",
]);

export function highestRole(roles: Array<Role | null | undefined>): Role | null {
  let result: Role | null = null;

  for (const role of roles) {
    if (role && (!result || roleRank[role] > roleRank[result])) {
      result = role;
    }
  }

  return result;
}

export function effectiveRole(resource: ResourceContext): Role | null {
  if (!resource.exists) {
    return null;
  }

  if (resource.instanceAdmin) {
    return "admin";
  }

  return highestRole([
    resource.membershipRole,
    resource.defaultRole,
    ...(resource.groupRoles ?? []),
  ]);
}

export function can(resource: ResourceContext, action: Action): boolean {
  const role = effectiveRole(resource);
  if (!role) {
    return false;
  }

  if (resource.archived) {
    if (action === "view") {
      return true;
    }

    if (action === "restore" || action === "permanent_delete") {
      return role === "admin";
    }

    return false;
  }

  if (role === "admin") {
    return adminActions.has(action);
  }

  const override = resource.permissionScheme?.[action];
  if (override) {
    return override.includes(role);
  }

  if (resource.extraPermissions?.includes(action)) {
    return true;
  }

  if (role === "editor") {
    return editorActions.has(action);
  }

  return action === "view";
}

/**
 * Throws NOT_FOUND for resources the caller cannot see, and FORBIDDEN only when the caller has a
 * role but lacks the specific action. This prevents private-resource existence leaks.
 */
export function assertCan(resource: ResourceContext, action: Action): void {
  if (can(resource, action)) {
    return;
  }

  if (!effectiveRole(resource)) {
    throw new AppError("NOT_FOUND", `${resource.kind} not found`);
  }

  throw new AppError(
    "FORBIDDEN",
    `You cannot ${action.replaceAll("_", " ")} this ${resource.kind}`,
  );
}
