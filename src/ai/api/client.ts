export interface AIClient {
  post<TRequest, TResponse>(path: string, body: TRequest): Promise<TResponse>;
}
