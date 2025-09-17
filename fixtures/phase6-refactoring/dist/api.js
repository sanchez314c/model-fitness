function wrapResponse(data, error = null) {
    return {
        success: error === null,
        data,
        error,
    };
}
export { wrapResponse };
//# sourceMappingURL=api.js.map