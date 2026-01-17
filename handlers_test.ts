import { expect } from "@std/expect";
import { STATUS_CODE } from "@std/http/status";
import { METHOD } from "@std/http/unstable-method";
import { toJson } from "@std/streams/to-json";
import {
  deleteHandler,
  getHandler,
  postHandler,
  putHandler,
} from "./handlers.ts";
import { getUrlPatternResult } from "./test_utils.ts";
import { Task } from "./types.ts";

Deno.test("postHandler()", async (t) => {
  const kv = await Deno.openKv(":memory:");

  await t.step("create task", async () => {
    const request = new Request("http://127.0.0.1:3333/tasks", {
      method: METHOD.Post,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: "Estudar Deno" }),
    });

    const response = await postHandler(request, kv);
    const body = (await toJson(response.body!)) as {
      message: string;
      data: Task;
    };

    expect(body.message).toBe("Task successfully created");
    expect(body.data.data.text).toBe("Estudar Deno");
    expect(body.data.data.completed).toBe(false);
  });

  await t.step("send an error if there are no request body", async () => {
    const request = new Request("http://127.0.0.1:3333/tasks", {
      method: METHOD.Post,
      headers: { "Content-Type": "application/json" },
    });

    const response = await postHandler(request, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Body in required");
  });

  await t.step("send an error if the request body in invalid", async () => {
    const request = new Request("http://127.0.0.1:3333/tasks", {
      method: METHOD.Post,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: 1 }),
    });

    const response = await postHandler(request, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Text property in required");
  });

  kv.close();
});

Deno.test("getHandler()", async (t) => {
  const kv = await Deno.openKv(":memory:");

  const postRequest = new Request("http://127.0.0.1:3333/tasks", {
    method: METHOD.Post,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "Estudar Deno" }),
  });

  const postResponse = await postHandler(postRequest, kv);
  const postBody = (await toJson(postResponse.body!)) as {
    message: string;
    data: Task;
  };

  const taskId = postBody.data.id;

  await t.step("get the only one task", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/${taskId}`, {
      method: METHOD.Get,
      headers: { "Content-Type": "application/json" },
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await getHandler(urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      data: Task;
    };

    expect(body.data.id).toBe(taskId);
    expect(body.data.data.text).toBe("Estudar Deno");
    expect(body.data.data.completed).toBe(false);
  });

  await t.step("get all tasks", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks`, {
      method: METHOD.Get,
      headers: { "Content-Type": "application/json" },
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await getHandler(urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      data: Task[];
    };

    expect(body.data).toHaveLength(1);
    expect(body.data[0].id).toBe(taskId);
    expect(body.data[0].data.text).toBe("Estudar Deno");
    expect(body.data[0].data.completed).toBe(false);
  });

  await t.step("send an error with no provided ID", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/123`, {
      method: METHOD.Get,
      headers: { "Content-Type": "application/json" },
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await getHandler(urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Task not found");
  });

  kv.close();
});

Deno.test("putHandler()", async (t) => {
  const kv = await Deno.openKv(":memory:");

  const putRequest = new Request("http://127.0.0.1:3333/tasks", {
    method: METHOD.Post,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "Estudar Deno" }),
  });

  const putResponse = await postHandler(putRequest, kv);
  const putBody = (await toJson(putResponse.body!)) as {
    message: string;
    data: Task;
  };

  const taskId = putBody.data.id;

  await t.step("update a task", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/${taskId}`, {
      method: METHOD.Put,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Estudar Linux",
        completed: true,
      }),
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await putHandler(request, urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      message: string;
      data: Task;
    };

    expect(body.message).toBe("Task successfully updated");
    expect(body.data.id).toBe(taskId);
    expect(body.data.data.text).toBe("Estudar Linux");
    expect(body.data.data.completed).toBe(true);
  });

  await t.step("send an error if there no id in pathname", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks`, {
      method: METHOD.Put,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Estudar Linux",
        completed: true,
      }),
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await putHandler(request, urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Invalid ID");
  });

  await t.step("send an error if the id in pathname is invalid", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/1234`, {
      method: METHOD.Put,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: "Estudar Linux",
        completed: true,
      }),
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await putHandler(request, urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Task not found");
  });

  await t.step("send an error if there is no request body", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/${taskId}`, {
      method: METHOD.Put,
      headers: { "Content-Type": "application/json" },
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await putHandler(request, urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Body in required");
  });

  await t.step("send an error if the request body is invalid", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/${taskId}`, {
      method: METHOD.Put,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        texto: "Estudar Linux",
        completado: true,
      }),
    });
    const urlPatternResult = getUrlPatternResult(request.url);

    const response = await putHandler(request, urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("Text or Completed properties are required");
  });

  kv.close();
});

Deno.test("deleteHandler()", async (t) => {
  const kv = await Deno.openKv(":memory:");

  const putRequest = new Request("http://127.0.0.1:3333/tasks", {
    method: METHOD.Post,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: "Estudar Swift" }),
  });

  const putResponse = await postHandler(putRequest, kv);
  const putBody = (await toJson(putResponse.body!)) as {
    message: string;
    data: Task;
  };

  const taskId = putBody.data.id;

  await t.step("delete a task", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks/${taskId}`, {
      method: METHOD.Delete,
      headers: { "Content-Type": "application/json" },
    });

    const urlPatternResult = getUrlPatternResult(request.url);
    const response = await deleteHandler(urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      message: string;
    };

    expect(body.message).toBe("Task successfully delete");
    expect(response.status).toBe(STATUS_CODE.OK);
  });

  await t.step("send an error if there no id on pathname", async () => {
    const request = new Request(`http://127.0.0.1:3333/tasks`, {
      method: METHOD.Delete,
      headers: { "Content-Type": "application/json" },
    });

    const urlPatternResult = getUrlPatternResult(request.url);
    const response = await deleteHandler(urlPatternResult, kv);
    const body = (await toJson(response.body!)) as {
      error: string;
    };

    expect(body.error).toBe("The ID must be provider");
    expect(response.status).toBe(STATUS_CODE.BadRequest);
  });

  kv.close();
});
