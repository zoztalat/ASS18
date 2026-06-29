import { NextFunction, Request, Response } from "express";
import { ZodError, ZodType } from "zod";
import { BadRequestException } from "../common/exceptions";
type keyRequestType = keyof Request;
type SchemaType = Partial<Record<keyRequestType, ZodType>>;

type IssuesType = Array<{
  key: keyRequestType;
  issues: Array<{
    message: string;
    path: Array<symbol | number | string | undefined | null>;
  }>;
}>;
export const validation = (schema: SchemaType) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const issues: IssuesType = [];

    for (const key of Object.keys(schema) as keyRequestType[]) {
      if (!schema[key]) continue;

      const validationResult = schema[key].safeParse(req[key]);
      if (!validationResult.success) {
        const error = validationResult.error as ZodError;
        issues.push({
          key,
          issues: error.issues.map((issue) => ({
            path: issue.path,
            message: issue.message,
          })),
        });
      }
    }
    if (issues.length) {
      throw new BadRequestException("Validation Error", issues);
    }

    next();
  };
};
