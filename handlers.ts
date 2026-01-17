import { STATUS_CODE } from "@std/http/status";
import { toJson } from "@std/streams/to-json";
import { taskDataSchema, taskTextSchema } from "./schemas.ts";
import type { Task, TaskData } from "./types.ts";
import { JsonResponse } from "./utils.ts";

export async function postHandler(request: Request, kv: Deno.Kv) {
  let body;
  try {
    body = (await toJson(request.body!)) as { text: string };
  } catch {
    return new JsonResponse(
      { error: "Body in required" },
      { status: STATUS_CODE.BadRequest },
    );
  }

  const resultBodyValidation = taskTextSchema.safeParse(body);
  if (!resultBodyValidation.success) {
    return new JsonResponse(
      {
        error: "Text property in required",
        message: resultBodyValidation.error.flatten().fieldErrors,
      },
      { status: STATUS_CODE.BadRequest },
    );
  }

  const taskId = crypto.randomUUID();
  const taskData: TaskData = {
    text: body.text,
    completed: false,
  };

  const result = await kv.set(["tasks", taskId], taskData);
  if (!result.ok) {
    return new JsonResponse(
      { error: "Failure to create a task" },
      { status: STATUS_CODE.InternalServerError },
    );
  }
  return new JsonResponse(
    {
      message: "Task successfully created",
      data: { id: taskId, data: taskData },
    },
    { status: STATUS_CODE.Created },
  );
}

export async function getHandler(
  params: URLPatternResult | undefined | null,
  kv: Deno.Kv,
) {
  const id = params?.pathname.groups.id;

  if (id) {
    const taskData = await kv.get(["tasks", id]);
    if (!taskData.value) {
      return new JsonResponse(
        { error: "Task not found" },
        { status: STATUS_CODE.NotFound },
      );
    }

    const task: Task = {
      id,
      data: taskData.value as TaskData,
    };

    return new JsonResponse({ data: task }, { status: STATUS_CODE.OK });
  }

  const tasksEntries = kv.list({ prefix: ["tasks"] });
  const kvTasks: Task[] = [];
  for await (const taskEntry of tasksEntries) {
    const kvTask: Task = {
      id: taskEntry.key[1] as string,
      data: taskEntry.value as TaskData,
    };
    kvTasks.push(kvTask);
  }

  return new JsonResponse({ data: kvTasks }, { status: STATUS_CODE.OK });
}

export async function putHandler(
  request: Request,
  params: URLPatternResult | undefined | null,
  kv: Deno.Kv,
) {
  const id = params?.pathname.groups.id;

  if (!id) {
    return new JsonResponse(
      { error: "Invalid ID" },
      { status: STATUS_CODE.BadRequest },
    );
  }

  const taskData = await kv.get(["tasks", id]);
  if (!taskData.value) {
    return new JsonResponse(
      { error: "Task not found" },
      { status: STATUS_CODE.BadRequest },
    );
  }

  let body;
  try {
    body = (await toJson(request.body!)) as TaskData;
  } catch {
    return new JsonResponse(
      { error: "Body in required" },
      { status: STATUS_CODE.BadRequest },
    );
  }

  const resultBodyValidation = taskDataSchema.safeParse(body);
  if (!resultBodyValidation.success) {
    return new JsonResponse(
      {
        error: "Text or Completed properties are required",
        message: resultBodyValidation.error.flatten().fieldErrors,
      },
      { status: STATUS_CODE.BadRequest },
    );
  }

  const result = await kv.set(["tasks", id], body);
  if (!result.ok) {
    return new JsonResponse(
      { error: "Failure to update a task" },
      { status: STATUS_CODE.InternalServerError },
    );
  }

  return new JsonResponse(
    {
      message: "Task successfully updated",
      data: { id, data: body },
    },
    { status: STATUS_CODE.OK },
  );
}

export async function deleteHandler(
  params: URLPatternResult | undefined | null,
  kv: Deno.Kv,
) {
  const id = params?.pathname.groups.id;

  if (!id) {
    return new JsonResponse(
      { error: "The ID must be provider" },
      { status: STATUS_CODE.BadRequest },
    );
  }

  await kv.delete(["tasks", id]);

  return new JsonResponse(
    {
      message: "Task successfully delete",
    },
    { status: STATUS_CODE.OK },
  );
}

export function defaultHandler() {
  return new JsonResponse(
    { error: "Not found" },
    {
      status: STATUS_CODE.NotFound,
    },
  );
}
