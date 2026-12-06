import type {
  ElementModel,
  LikeC4Model,
  RelationshipModel,
  UnknownLayouted,
} from "likec4/model";

/** A LikeC4 model with layouted views, as `likec4:model/<project>` provides. */
export type LayoutedModel = LikeC4Model<UnknownLayouted>;

/** An element of a {@link LayoutedModel}. */
export type ModelElement = ElementModel<UnknownLayouted>;

/** A relationship of a {@link LayoutedModel}. */
export type ModelRelationship = RelationshipModel<UnknownLayouted>;
