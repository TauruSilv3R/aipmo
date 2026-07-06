import * as React from "react";
import {
  Button,
  Card,
  CardHeader,
  FluentProvider,
  Link,
  Text,
  makeStyles,
  shorthands,
  tokens,
  webLightTheme
} from "@fluentui/react-components";

export interface DocumentGenerationPanelViewProps {
  projectName: string;
  generationStatus: string;
  lastArtifactUrl: string;
  canGenerate: boolean;
  onGenerateSelected: () => void;
}

const useStyles = makeStyles({
  shell: {
    width: "100%",
    minWidth: "280px",
    color: tokens.colorNeutralForeground1
  },
  card: {
    ...shorthands.borderRadius(tokens.borderRadiusMedium),
    ...shorthands.border("1px", "solid", tokens.colorNeutralStroke2),
    boxShadow: "none"
  },
  body: {
    display: "grid",
    rowGap: tokens.spacingVerticalM
  },
  actions: {
    display: "flex",
    flexWrap: "wrap",
    gap: tokens.spacingHorizontalS
  },
  meta: {
    display: "grid",
    rowGap: tokens.spacingVerticalXXS
  },
  artifact: {
    display: "inline-flex",
    alignItems: "center",
    gap: tokens.spacingHorizontalXS
  }
});

export function DocumentGenerationPanelView(props: DocumentGenerationPanelViewProps): JSX.Element {
  const styles = useStyles();
  const disabled = !props.canGenerate;

  return (
    <FluentProvider theme={webLightTheme} className={styles.shell}>
      <Card className={styles.card}>
        <CardHeader
          header={<Text weight="semibold">{props.projectName}</Text>}
          description={<Text size={200}>Status: {props.generationStatus}</Text>}
        />
        <div className={styles.body}>
          <div className={styles.actions}>
            <Button
              appearance="primary"
              disabled={disabled}
              onClick={props.onGenerateSelected}
            >
              Generate selected documents
            </Button>
          </div>

          <div className={styles.meta}>
            {props.lastArtifactUrl ? (
              <Link className={styles.artifact} href={props.lastArtifactUrl} target="_blank">
                Open latest generated document
              </Link>
            ) : (
              <Text size={200}>No generated document yet.</Text>
            )}
            {!props.canGenerate && (
              <Text size={200}>Generation is unavailable until setup and permissions are complete.</Text>
            )}
          </div>
        </div>
      </Card>
    </FluentProvider>
  );
}
