
export class AppError extends Error {

    public statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);

        this.statusCode = statusCode;

        // Maintain the correct prototype chain
        Object.setPrototypeOf(this, AppError.prototype);
    }
}
