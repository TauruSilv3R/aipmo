import * as React from "react";
import { createRoot, Root } from "react-dom/client";
import { DocumentGenerationPanelView } from "./src/DocumentGenerationPanelView";
import { IInputs, IOutputs } from "./generated/ManifestTypes";

export class DocumentGenerationPanel implements ComponentFramework.StandardControl<IInputs, IOutputs> {
  private container!: HTMLDivElement;
  private root?: Root;
  private context!: ComponentFramework.Context<IInputs>;

  public init(
    context: ComponentFramework.Context<IInputs>,
    notifyOutputChanged: () => void,
    state: ComponentFramework.Dictionary,
    container: HTMLDivElement
  ): void {
    this.context = context;
    this.container = container;
    this.root = createRoot(container);
  }

  public updateView(context: ComponentFramework.Context<IInputs>): void {
    this.context = context;

    const projectName = context.parameters.projectName.raw ?? "Untitled project";
    const generationStatus = context.parameters.generationStatus.raw ?? "Ready";
    const lastArtifactUrl = context.parameters.lastArtifactUrl.raw ?? "";
    const canGenerate = context.parameters.canGenerate.raw === true;

    this.root?.render(
      React.createElement(DocumentGenerationPanelView, {
        projectName,
        generationStatus,
        lastArtifactUrl,
        canGenerate,
        onGenerateSelected: () => this.context.events.onGenerateSelected()
      })
    );
  }

  public getOutputs(): IOutputs {
    return {};
  }

  public destroy(): void {
    this.root?.unmount();
  }
}
