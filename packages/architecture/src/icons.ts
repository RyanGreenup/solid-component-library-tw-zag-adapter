import ArchiveIcon from "@lucide/solid/icons/archive";
import BoxIcon from "@lucide/solid/icons/box";
import CogIcon from "@lucide/solid/icons/cog";
import DatabaseIcon from "@lucide/solid/icons/database";
import GlobeIcon from "@lucide/solid/icons/globe";
import LayersIcon from "@lucide/solid/icons/layers";
import ListOrderedIcon from "@lucide/solid/icons/list-ordered";
import MonitorIcon from "@lucide/solid/icons/monitor";
import PlugIcon from "@lucide/solid/icons/plug";
import UserIcon from "@lucide/solid/icons/user";
import UsersIcon from "@lucide/solid/icons/users";
import WorkflowIcon from "@lucide/solid/icons/workflow";
import ZapIcon from "@lucide/solid/icons/zap";

import type { NodeKindName } from "./schema";
import type { Category } from "./semantics";

type Icon = typeof BoxIcon;

const KIND_ICONS: Record<NodeKindName, Icon> = {
  actor: UserIcon,
  cache: ZapIcon,
  client: MonitorIcon,
  component: LayersIcon,
  database: DatabaseIcon,
  "external-system": PlugIcon,
  gateway: GlobeIcon,
  "object-store": ArchiveIcon,
  queue: ListOrderedIcon,
  service: BoxIcon,
  worker: CogIcon,
};

const CATEGORY_ICONS: Record<Category, Icon> = {
  background: WorkflowIcon,
  clients: UsersIcon,
  core: BoxIcon,
  data: DatabaseIcon,
  external: PlugIcon,
  ingress: GlobeIcon,
};

export { CATEGORY_ICONS, KIND_ICONS };
export type { Icon };
