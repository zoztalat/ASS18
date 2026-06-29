import { Gender, Provider, UserRole } from "../../common/enums";
import { IUser } from "../../common/interfaces/user.interface";
import { model, models, Schema } from "mongoose";

const userSchema = new Schema<IUser>(
  {
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: {
      type: String,
      required: function (this: IUser) {
        return this.provider === Provider.SYSTEM;
      },
    },
    createdAt: { type: Date },
    updatedAt: { type: Date },
    phone: { type: String },
    profilePicture: { type: String },
    profileCoverPicture: { type: String },
    gender: { type: Number, enum: Gender, default: Gender.MALE },
    provider: { type: Number, enum: Provider, default: Provider.SYSTEM },
    role: { type: Number, enum: UserRole, default: UserRole.USER },
    changeCredentialsTime: { type: Date },
    DOB: { type: Date },
    confirmEmail: { type: String },
  },
  {
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    optimisticConcurrency: true,
    autoIndex: true,
    strict: true,
    timestamps: true,
    collection: "users",
    strictQuery: true,
  },
);

userSchema
  .virtual("username")
  .set(function (value: string) {
    const [firstName, lastName] = value.split(" ");
    this.firstName = firstName || "";
    this.lastName = lastName || "";
  })
  .get(function () {
    return `${this.firstName} ${this.lastName}`;
  });

export const UserModel = models.user || model<IUser>("user", userSchema);
