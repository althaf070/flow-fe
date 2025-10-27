"use client";

import { useState, useCallback, useRef, CSSProperties } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
  Node,
  Edge,
  Connection,
  NodeChange,
  EdgeChange,
  Handle,
  Position,
  ReactFlowInstance
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";

// 🧩 Define types for custom node data
type BaseNodeData = {
  onUpdate?: (key: string, value: any) => void;
};

type TextNodeData = BaseNodeData & {
  message: string;
};

type InteractiveNodeData = BaseNodeData & {
  type: "button" | "list";
  content: string;
  options: string[]; // e.g., button texts or list items
};

type TemplateNodeData = BaseNodeData & {
  templateName: string;
  parameters: string[]; // placeholders for template params
};

type ConditionNodeData = BaseNodeData & {
  condition: string; // e.g., "user_response == 'yes'"
};

// Union type for all node data
type ChatNodeData =
  | TextNodeData
  | InteractiveNodeData
  | TemplateNodeData
  | ConditionNodeData;

// 🎨 Custom Node Styles
const nodeStyle: CSSProperties = {
  padding: "10px",
  border: "1px solid #ddd",
  borderRadius: "5px",
  background: "white",
  width: "200px",
  boxShadow: "0 2px 5px rgba(0,0,0,0.1)"
};

const inputStyle: CSSProperties = {
  width: "100%",
  marginBottom: "5px"
};

// 🛠️ Custom Node Components

// Text Message Node
const TextNode = ({ data, id }: { data: TextNodeData; id: string }) => {
  return (
    <div style={nodeStyle}>
      <Handle type="target" position={Position.Top} />
      <div>
        <strong>Text Message</strong>
        <input
          style={inputStyle}
          value={data.message}
          onChange={(e) => data.onUpdate?.("message", e.target.value)}
          placeholder="Enter message..."
        />
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

// Interactive Message Node
const InteractiveNode = ({
  data,
  id
}: {
  data: InteractiveNodeData;
  id: string;
}) => {
  return (
    <div style={nodeStyle}>
      <Handle type="target" position={Position.Top} />
      <div>
        <strong>Interactive Message</strong>
        <select
          style={inputStyle}
          value={data.type}
          onChange={(e) =>
            data.onUpdate?.("type", e.target.value as "button" | "list")
          }
        >
          <option value="button">Buttons</option>
          <option value="list">List</option>
        </select>
        <input
          style={inputStyle}
          value={data.content}
          onChange={(e) => data.onUpdate?.("content", e.target.value)}
          placeholder="Enter content..."
        />
        <textarea
          style={{ ...inputStyle, height: "60px" }}
          value={data.options.join("\n")}
          onChange={(e) =>
            data.onUpdate?.("options", e.target.value.split("\n"))
          }
          placeholder="Options (one per line)"
        />
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

const TemplateNode = ({ data, id }: { data: TemplateNodeData; id: string }) => {
  return (
    <div style={nodeStyle}>
      <Handle type="target" position={Position.Top} />
      <div>
        <strong>Template Message</strong>
        <input
          style={inputStyle}
          value={data.templateName}
          onChange={(e) => data.onUpdate?.("templateName", e.target.value)}
          placeholder="Template name..."
        />
        <textarea
          style={{ ...inputStyle, height: "60px" }}
          value={data.parameters.join("\n")}
          onChange={(e) =>
            data.onUpdate?.("parameters", e.target.value.split("\n"))
          }
          placeholder="Parameters (one per line)"
        />
      </div>
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

// Condition Node (with branching)
const ConditionNode = ({
  data,
  id
}: {
  data: ConditionNodeData;
  id: string;
}) => {
  return (
    <div style={nodeStyle}>
      <Handle type="target" position={Position.Top} />
      <div>
        <strong>Condition</strong>
        <input
          style={inputStyle}
          value={data.condition}
          onChange={(e) => data.onUpdate?.("condition", e.target.value)}
          placeholder="Enter condition (e.g., response == 'yes')"
        />
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          position: "relative"
        }}
      >
        <Handle
          type="source"
          position={Position.Bottom}
          id="true"
          style={{ left: "25%" }}
        />
        <span style={{ position: "absolute", left: "15%", bottom: "-20px" }}>
          True
        </span>
        <Handle
          type="source"
          position={Position.Bottom}
          id="false"
          style={{ left: "75%" }}
        />
        <span style={{ position: "absolute", left: "65%", bottom: "-20px" }}>
          False
        </span>
      </div>
    </div>
  );
};

// 🎯 Main Component
const EditorIndex = () => {
  // ID Generator
  let idCounter = 0;
  const getId = () => `node_${idCounter++}`;

  // Initial Setup
  const initialNodes: Node<ChatNodeData>[] = [];
  const initialEdges: Edge[] = [];

  const [nodes, setNodes] = useState<Node<ChatNodeData>[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const [reactFlowInstance, setReactFlowInstance] =
    useState<ReactFlowInstance | null>(null);

  const reactFlowWrapper = useRef<HTMLDivElement>(null);

  // 🧠 Handlers
  const onNodesChange = useCallback(
    (changes: any) => setNodes((nds) => applyNodeChanges(changes, nds)),
    []
  );

  const onEdgesChange = useCallback(
    (changes: EdgeChange[]) =>
      setEdges((eds) => applyEdgeChanges(changes, eds)),
    []
  );

  const onConnect = useCallback(
    (params: Connection) =>
      setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    []
  );

  // ✨ Update Node Data
  const updateNodeData = (id: string, updates: Partial<ChatNodeData>) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...updates } } : n
      )
    );
  };

  // 🔗 Drag and Drop Handlers
  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      if (!reactFlowInstance || !reactFlowWrapper.current) return;

      const type = event.dataTransfer.getData("application/reactflow");
      if (!type) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x:
          event.clientX - reactFlowWrapper.current.getBoundingClientRect().left,
        y: event.clientY - reactFlowWrapper.current.getBoundingClientRect().top
      });

      const newId = getId();
      let newData: ChatNodeData;

      switch (type) {
        case "text":
          newData = {
            message: "",
            onUpdate: (key, value) => updateNodeData(newId, { [key]: value })
          };
          break;
        case "interactive":
          newData = {
            type: "button",
            content: "",
            options: [],
            onUpdate: (key, value) => updateNodeData(newId, { [key]: value })
          };
          break;
        case "template":
          newData = {
            templateName: "",
            parameters: [],
            onUpdate: (key, value) => updateNodeData(newId, { [key]: value })
          };
          break;
        case "condition":
          newData = {
            condition: "",
            onUpdate: (key, value) => updateNodeData(newId, { [key]: value })
          };
          break;
        default:
          return;
      }

      const newNode: Node<ChatNodeData> = {
        id: newId,
        type,
        position,
        data: newData
      };

      setNodes((nds) => [...nds, newNode]);
    },
    [reactFlowInstance]
  );

  const onDragStart = (event: React.DragEvent, nodeType: string) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.effectAllowed = "move";
  };

  // 📦 Node Types
  const nodeTypes = {
    text: TextNode,
    interactive: InteractiveNode,
    template: TemplateNode,
    condition: ConditionNode
  };

  // 💅 Render
  return (
    <div style={{ display: "flex", width: "100vw", height: "100vh" }}>
      {/* Sidebar for Draggable Nodes */}
      <div
        style={{
          width: "200px",
          padding: "10px",
          borderRight: "1px solid #ddd",
          background: "#f8f9fa"
        }}
      >
        <h3>Nodes</h3>
        <div
          draggable
          onDragStart={(e) => onDragStart(e, "text")}
          style={{
            padding: "10px",
            margin: "5px 0",
            background: "#e3f2fd",
            border: "1px solid #2196f3",
            cursor: "grab"
          }}
        >
          Text Message
        </div>
        <div
          draggable
          onDragStart={(e) => onDragStart(e, "interactive")}
          style={{
            padding: "10px",
            margin: "5px 0",
            background: "#e8f5e9",
            border: "1px solid #4caf50",
            cursor: "grab"
          }}
        >
          Interactive Message
        </div>
        <div
          draggable
          onDragStart={(e) => onDragStart(e, "template")}
          style={{
            padding: "10px",
            margin: "5px 0",
            background: "#fff3e0",
            border: "1px solid #ff9800",
            cursor: "grab"
          }}
        >
          Template Message
        </div>
        <div
          draggable
          onDragStart={(e) => onDragStart(e, "condition")}
          style={{
            padding: "10px",
            margin: "5px 0",
            background: "#f3e5f5",
            border: "1px solid #9c27b0",
            cursor: "grab"
          }}
        >
          Condition
        </div>
      </div>

      {/* React Flow Canvas */}
      <div
        style={{ flex: 1 }}
        ref={reactFlowWrapper}
        onDragOver={onDragOver}
        onDrop={onDrop}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onInit={setReactFlowInstance}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
    </div>
  );
};

export default EditorIndex;
