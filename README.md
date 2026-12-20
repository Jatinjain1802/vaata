# Vaata — ERP and field operations

A multi-application workspace for wholesale business administration, field sales and delivery operations. See the [project report](project.md) for the detailed architecture and intended workflows.

## Applications

| Directory | Role |
|---|---|
| [VaataERP/CRM](VaataERP/CRM) | Web administration frontend |
| [VaataERP/server](VaataERP/server) | Shared backend |
| [Vaata-salesApp](Vaata-salesApp) | React Native field sales application |
| [Delivery-App](Delivery-App) | React Native delivery application |

The project report describes a React/Vite frontend, Express backend, MySQL database, Socket.IO and Firebase integration, with native mobile clients for Android and iOS.

## Development

Install dependencies separately in each application directory containing a package manifest. For the mobile apps, configure the React Native Android or iOS toolchain and inspect the local package scripts for launch commands. Configure the shared backend and database before connecting the clients. Use local credentials and avoid committing environment secrets.

## Further reading

- [Architecture and workflows](project.md)
- [ERP workspace](VaataERP)

The repository contains separate applications rather than a single root-level runnable package. End-to-end setup and deployment have not been tested in this documentation review.
