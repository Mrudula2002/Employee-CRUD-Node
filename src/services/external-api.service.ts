import axios from "axios";
import logger from "../utils/logger.js";
import axiosRetry from "axios-retry";

const proxyUrl = process.env.HTTPS_PROXY;

// Configure proxy settings if HTTPS_PROXY is set
const proxyConfig = proxyUrl
    ? (() => {
          const parsedUrl = new URL(proxyUrl);

          return {
              protocol: parsedUrl.protocol.replace(":", ""),
              host: parsedUrl.hostname,
              port: Number(parsedUrl.port),
          };
      })()
    : false;

const externalApi = axios.create({
    baseURL: "https://jsonplaceholder.typicode.com",
    //Invalid / wrong url to test axios retry mechanism, graceful degradation, and fallback response handling
    // baseURL: "https://invalid-example-domain-12345.com",
    timeout: 5000,
    headers: {
        Accept: "application/json",
    },
    proxy: proxyConfig,
});

// REQUEST INTERCEPTOR
externalApi.interceptors.request.use(
    (config) => {
        logger.debug(
            {
                method: config.method,
                url: config.url,
            },
            "Outgoing external API request",
        );

        return config;
    },
    (error) => Promise.reject(error),
);

// RESPONSE INTERCEPTOR
externalApi.interceptors.response.use(
    (response) => {
        logger.info(
            {
                status: response.status,
                url: response.config.url,
            },
            "External API response received",
        );

        return response;
    },
    (error) => Promise.reject(error),
);

// SERVICE FUNCTION
export const getExternalUsers = async () => {
    const response = await externalApi.get("/users");
    return response.data;
};

axiosRetry(externalApi, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
        return (
            error.config?.method === "get" && axiosRetry.isNetworkOrIdempotentRequestError(error)
        );
    },
    onRetry: (retryCount, error, requestConfig) => {
        logger.warn(
            {
                retryCount,
                url: requestConfig.url,
                error: error.message,
            },
            "Retrying external API request",
        );
    },
});
