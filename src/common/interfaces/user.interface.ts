import { Gender, Provider, UserRole } from "../enums";

export interface IUser {
  firstName: string;
  lastName: string;
  username?: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
  phone?: string;
  profilePicture?: string;
  profileCoverPicture?: string;
  gender?: Gender;
  provider?: Provider;
  role: UserRole;
  changeCredentialsTime?: Date;
  DOB?: Date;
  confirmEmail?: string;
}
