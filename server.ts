import { type Route, route } from "@std/http/unstable-route";
import {
  defaultHandler,
  deleteHandler,
  getHandler,
  postHandler,
  putHandler,
} from "./handlers.ts";
import { JsonResponse } from "./utils.ts";

const kv = await Deno.openKv();

const routes: Route[] = [
  {
    method: ["POST", "GET", "PUT", "DELETE"],
    pattern: new URLPattern({ pathname: "/tasks/:id?" }),
    handler: (request: Request, params) => {
      switch (request.method) {
        case "POST":
          return postHandler(request, kv);
        case "GET":
          return getHandler(params, kv);
        case "PUT":
          return putHandler(request, params, kv);
        case "DELETE":
          return deleteHandler(params, kv);
        default:
          return new JsonResponse(
            { error: "HTTP method not supported" },
            {
              status: 405,
            },
          );
      }
    },
  },
];

Deno.serve(
  { port: 3333, hostname: "127.0.0.1" },
  route(routes, defaultHandler),
);
