const k8s = require("@kubernetes/client-node");
const express = require("express");
const cors = require("cors");
const app = express();
app.use(cors());

const port = process.env.PORT || 3002;

// Configuration du client Kubernetes
const kc = new k8s.KubeConfig(); //crée une nouvelle instance de la classe KubeConfig à l'aide du constructeur fourni par la bibliothèque k8s
kc.loadFromFile("//wsl.localhost/Ubuntu/root/.kube/config"); //charger un fichier de configuration Kubernetes à partir d'un chemin de fichier spécifique

const k8sApi = kc.makeApiClient(k8s.CoreV1Api); // crée une instance de l'objet client pour l'API CoreV1 de Kubernetes

const k8sNetworkingApi = kc.makeApiClient(k8s.NetworkingV1Api);

// Définit une route pour afficher les ingresses.
app.get("/ingresses", async (req, res) => {
  try {
    const namespace = "default"; // Remplacez par l'espace de noms de votre choix
    const result = await k8sNetworkingApi.listNamespacedIngress(namespace);
    res.json(result.body);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

//app.get('/pods', async (req, res) => {
// try {
//    const pods = await k8sApi.listNamespacedPod('default');
//
//   res.json(pods.body.items);
//  } catch (error) {
//  res.status(500).json({ message: 'Error fetching pods', error });
//// }
//});

// Définit une route pour afficher les nodes.
app.get("/nodes", async (req, res) => {
  try {
    const nodes = await k8sApi.listNode("default"); // Récupère la liste des nodes
    res.json(nodes.body.items);
  } catch (error) {
    res.status(500).json({ message: "Error fetching nodes", error });
  }
});

// Définit une route pour afficher les pods.
app.get("/podssse", (req, res) => {
  k8sApi
    .listPodForAllNamespaces() // Récupère la liste des pods
    .then((response) => {
      res.json(response.body);
    })
    .catch((err) => {
      res.status(500).send(err);
    });
});

app.get("/api/pods/:namespace", async (req, res) => {
  const namespace = req.params.namespace;

  try {
    const pods = await k8sApi.listNamespacedPod(namespace);
    res.status(200).json(pods.body.items.map((item) => item.metadata.name));
  } catch (err) {
    res
      .status(500)
      .json({ error: `Error while fetching the pods: ${err.message}` });
  }
});

app.get("/api/pods/:name", async (req, res) => {
  try {
    const { name } = req.params;
    const response = await k8sApi.listPodForAllNamespaces();
    const pod = response.body.items.find((pod) => pod.metadata.name === name);

    if (pod) {
      res.json(pod);
    } else {
      res.status(404).send("Pod introuvable");
    }
  } catch (err) {
    console.error("Erreur lors de la récupération des détails du pod:", err);
    res.status(500).send("Erreur lors de la récupération des détails du pod");
  }
});

//Définit une route pour afficher LOGS

app.get("/api/logs/:namespace/:pod", async (req, res) => {
  const namespace = req.params.namespace;
  const pod = req.params.pod;

  try {
    const logs = await k8sApi.readNamespacedPodLog(pod, namespace);
    res.status(200).json(logs.body);
  } catch (err) {
    res
      .status(500)
      .json({ error: `Error while fetching the logs: ${err.message}` });
  }
});

// Définit une route pour afficher les pods.
app.get("/api/namespaces", async (req, res) => {
  try {
    const namespaces = await k8sApi.listNamespace(); // Route pour récupérer la liste des namespaces

    res.status(200).json(namespaces.body.items);
  } catch (err) {
    res
      .status(500)
      .json({
        error: `Erreur lors de la récupération des namespaces: ${err.message}`,
      });
  }
});

// Définit une route pour afficher  des Ingress
app.get("/api/ingresses", async (req, res) => {
  try {
    const ingresses = await k8sApi.listIngressForAllNamespaces();
    res.status(200).json(ingresses.body.items);
  } catch (err) {
    res
      .status(500)
      .json({
        error: `Erreur lors de la récupération des Ingress: ${err.message}`,
      });
  }
});
//Définit une route pour afficher les information de chaque pod.

app.get("/pods/:namespace/:name", (req, res) => {
  const { namespace, name } = req.params;
  k8sApi
    .readNamespacedPod(name, namespace)
    .then((response) => {
      res.json(response.body);
    })
    .catch((err) => {
      res.status(500).send(err);
    });
});

//Définit une route pour afficher les status.

app.get("/status/:namespace/:pod", async (req, res) => {
  try {
    const namespace = req.params.namespace;
    const podName = req.params.pod;
    const pod = await k8sApi.readNamespacedPod(podName, namespace);
    res.json({
      status: pod.body.status.phase,
    });
  } catch (err) {
    res.status(500).send(err);
  }
});

app.get("/services", async (req, res) => {
  try {
    const services = await k8sApi.listServiceForAllNamespaces();
    res.json(services.body);
  } catch (err) {
    res.status(500).send(err);
  }
});

//Définit une route pour afficher les descriptions.
app.get("/desc/:namespace/:name", async (req, res) => {
  try {
    const { body: pod } = await k8sApi.readNamespacedPod(
      req.params.name,
      req.params.namespace
    );
    const { body: events } = await k8sApi.listNamespacedEvent(
      req.params.namespace
    );

    const podEvents = events.items.filter(
      (event) =>
        event.involvedObject.kind === "Pod" &&
        event.involvedObject.name === req.params.name
    );

    res.json({
      pod,
      events: podEvents,
    });
  } catch (err) {
    res.status(500).send(err);
  }
});

app.get("/logs/:namespace/:pod", async (req, res) => {
  try {
    const { body } = await k8sApi.readNamespacedPodLog(
      req.params.pod,
      req.params.namespace
    );
    res.send(body);
  } catch (error) {
    res.status(500).send(error);
  }
});

app.listen(port, () => {
  console.log(`Kubernetes dashboard listening at http://localhost:${port}`);
});
