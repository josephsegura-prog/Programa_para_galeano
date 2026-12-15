const functionsRoot = "/home/deno/functions";
const notFound = () => Response.json({ error: "Function not found" }, { status: 404 });

Deno.serve(
  {
    onError(error) {
      console.error("Edge Functions router failed:", error);
      return Response.json({ error: "Internal Server Error" }, { status: 500 });
    },
  },
  async (request) => {
    const functionName = new URL(request.url).pathname.split("/")[1];
    if (!functionName || !/^[a-zA-Z0-9_-]+$/.test(functionName)) {
      return notFound();
    }

    const servicePath = `${functionsRoot}/${functionName}`;
    try {
      const service = await Deno.stat(servicePath);
      if (!service.isDirectory) {
        return notFound();
      }
    } catch (error) {
      if (error instanceof Deno.errors.NotFound) {
        return notFound();
      }
      throw error;
    }

    try {
      const worker = await EdgeRuntime.userWorkers.create({
        servicePath,
        memoryLimitMb: 256,
        workerTimeoutMs: 400_000,
        context: { supervisor: { requestAbsentTimeoutMs: 60_000 } },
        noModuleCache: false,
        envVars: Object.entries({
          ...Deno.env.toObject(),
          SUPABASE_FUNCTION_SLUG: functionName,
        }),
      });
      return await worker.fetch(request);
    } catch (error) {
      console.error(`Edge Function ${functionName} failed:`, error);
      return Response.json({ error: "Function execution failed" }, { status: 500 });
    }
  },
);
