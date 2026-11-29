//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class StampCodesApi {
  StampCodesApi([ApiClient? apiClient])
      : apiClient = apiClient ?? defaultApiClient;

  final ApiClient apiClient;

  /// Issue a one-time code for the demo merchant (valid 5 minutes)
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [CreateStampCodeDto] createStampCodeDto (required):
  Future<Response> createStampCodeWithHttpInfo(
    CreateStampCodeDto createStampCodeDto, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/stamp-codes';

    // ignore: prefer_final_locals
    Object? postBody = createStampCodeDto;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Issue a one-time code for the demo merchant (valid 5 minutes)
  ///
  /// Parameters:
  ///
  /// * [CreateStampCodeDto] createStampCodeDto (required):
  Future<StampCodeDto?> createStampCode(
    CreateStampCodeDto createStampCodeDto, {
    Future<void>? abortTrigger,
  }) async {
    final response = await createStampCodeWithHttpInfo(
      createStampCodeDto,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty &&
        response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'StampCodeDto',
      ) as StampCodeDto;
    }
    return null;
  }

  /// Status and merchant of a code
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] code (required):
  Future<Response> getStampCodeWithHttpInfo(
    String code, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/stamp-codes/{code}'.replaceAll('{code}', code);

    // ignore: prefer_final_locals
    Object? postBody;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>[];

    return apiClient.invokeAPI(
      path,
      'GET',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Status and merchant of a code
  ///
  /// Parameters:
  ///
  /// * [String] code (required):
  Future<StampCodeDto?> getStampCode(
    String code, {
    Future<void>? abortTrigger,
  }) async {
    final response = await getStampCodeWithHttpInfo(
      code,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty &&
        response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'StampCodeDto',
      ) as StampCodeDto;
    }
    return null;
  }

  /// Consume a code and add its stamps to the customer card
  ///
  /// Note: This method returns the HTTP [Response].
  ///
  /// Parameters:
  ///
  /// * [String] code (required):
  ///
  /// * [RedeemStampCodeDto] redeemStampCodeDto (required):
  Future<Response> redeemStampCodeWithHttpInfo(
    String code,
    RedeemStampCodeDto redeemStampCodeDto, {
    Future<void>? abortTrigger,
  }) async {
    // ignore: prefer_const_declarations
    final path = r'/api/stamp-codes/{code}/redeem'.replaceAll('{code}', code);

    // ignore: prefer_final_locals
    Object? postBody = redeemStampCodeDto;

    final queryParams = <QueryParam>[];
    final headerParams = <String, String>{};
    final formParams = <String, String>{};

    const contentTypes = <String>['application/json'];

    return apiClient.invokeAPI(
      path,
      'POST',
      queryParams,
      postBody,
      headerParams,
      formParams,
      contentTypes.isEmpty ? null : contentTypes.first,
      abortTrigger: abortTrigger,
    );
  }

  /// Consume a code and add its stamps to the customer card
  ///
  /// Parameters:
  ///
  /// * [String] code (required):
  ///
  /// * [RedeemStampCodeDto] redeemStampCodeDto (required):
  Future<RedeemResultDto?> redeemStampCode(
    String code,
    RedeemStampCodeDto redeemStampCodeDto, {
    Future<void>? abortTrigger,
  }) async {
    final response = await redeemStampCodeWithHttpInfo(
      code,
      redeemStampCodeDto,
      abortTrigger: abortTrigger,
    );
    if (response.statusCode >= HttpStatus.badRequest) {
      throw ApiException(response.statusCode, await _decodeBodyBytes(response));
    }
    // When a remote server returns no body with a status of 204, we shall not decode it.
    // At the time of writing this, `dart:convert` will throw an "Unexpected end of input"
    // FormatException when trying to decode an empty string.
    if (response.body.isNotEmpty &&
        response.statusCode != HttpStatus.noContent) {
      return await apiClient.deserializeAsync(
        await _decodeBodyBytes(response),
        'RedeemResultDto',
      ) as RedeemResultDto;
    }
    return null;
  }
}
