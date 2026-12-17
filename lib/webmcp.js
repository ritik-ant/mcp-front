"use client";

import { useEffect, useRef, useState } from "react";
import catalog from "../protocol/webmcp-tools.json";

export function useWebMcpTool(name, executor, enabled = true) {
  const executorRef = useRef(executor);
  executorRef.current = executor;
  const [status, setStatus] = useState("Preparing the browser tool…");

  useEffect(() => {
    if (!enabled) {
      setStatus("WebMCP tool is not registered until this page is ready.");
      return undefined;
    }

    const definition = catalog.tools.find((tool) => tool.name === name);
    if (!definition) {
      setStatus("This page does not register a browser tool.");
      return undefined;
    }

    const controller = new AbortController();
    let legacy = false;
    let cancelled = false;

    const tool = {
      name: definition.name,
      naturalLanguageProperties: definition.naturalLanguageProperties,
      async execute(input) {
        return executorRef.current(input || {});
      },
    };

    async function register() {
      try {
        if (window.toolManager?.registerTool) {
          await window.toolManager.registerTool(tool, { signal: controller.signal });
          if (!cancelled) {
            setStatus(`WebMCP registered “${definition.name}” with the browser tool manager.`);
          }
          return;
        }

        const context = document.modelContext || window.navigator.modelContext;
        if (context?.registerTool) {
          legacy = true;
          const props = definition.naturalLanguageProperties;
          await context.registerTool({
            name: definition.name,
            title: props.title,
            description: props.description,
            inputSchema: props.inputSchema,
            execute: tool.execute,
          });
          if (!cancelled) setStatus(`WebMCP registered “${definition.name}” with modelContext.`);
          return;
        }

        if (!cancelled) {
          setStatus(
            "This browser has no WebMCP tool manager. The form still works. Remote agents use MCP on the API."
          );
        }
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        setStatus(error?.message || "The browser rejected this WebMCP tool.");
      }
    }

    register();

    return () => {
      cancelled = true;
      controller.abort();
      if (!legacy) return;
      const context = document.modelContext || window.navigator.modelContext;
      if (!context?.unregisterTool) return;
      try {
        context.unregisterTool(name);
      } catch {
        // The browser already dropped the tool with the document.
      }
    };
  }, [enabled, name]);

  return status;
}
