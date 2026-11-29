//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//
// @dart=2.18

// ignore_for_file: unused_element, unused_import
// ignore_for_file: always_put_required_named_parameters_first
// ignore_for_file: constant_identifier_names
// ignore_for_file: lines_longer_than_80_chars

part of api_client;

class StampCodeDto {
  /// Returns a new [StampCodeDto] instance.
  StampCodeDto({
    required this.code,
    required this.expiresAt,
    required this.merchantId,
    required this.stamps,
    required this.status,
  });

  /// One-time code
  String code;

  DateTime expiresAt;

  String merchantId;

  num stamps;

  StampCodeStatus status;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      other is StampCodeDto &&
          other.code == code &&
          other.expiresAt == expiresAt &&
          other.merchantId == merchantId &&
          other.stamps == stamps &&
          other.status == status;

  @override
  int get hashCode =>
      // ignore: unnecessary_parenthesis
      (code.hashCode) +
      (expiresAt.hashCode) +
      (merchantId.hashCode) +
      (stamps.hashCode) +
      (status.hashCode);

  @override
  String toString() =>
      'StampCodeDto[code=$code, expiresAt=$expiresAt, merchantId=$merchantId, stamps=$stamps, status=$status]';

  Map<String, dynamic> toJson() {
    final json = <String, dynamic>{};
    json[r'code'] = this.code;
    json[r'expiresAt'] = this.expiresAt.toUtc().toIso8601String();
    json[r'merchantId'] = this.merchantId;
    json[r'stamps'] = this.stamps;
    json[r'status'] = this.status;
    return json;
  }

  /// Returns a new [StampCodeDto] instance and imports its values from
  /// [value] if it's a [Map], null otherwise.
  // ignore: prefer_constructors_over_static_methods
  static StampCodeDto? fromJson(dynamic value) {
    if (value is Map) {
      final json = value.cast<String, dynamic>();

      // Ensure that the map contains the required keys.
      // Note 1: the values aren't checked for validity beyond being non-null.
      // Note 2: this code is stripped in release mode!
      assert(() {
        assert(json.containsKey(r'code'),
            'Required key "StampCodeDto[code]" is missing from JSON.');
        assert(json[r'code'] != null,
            'Required key "StampCodeDto[code]" has a null value in JSON.');
        assert(json.containsKey(r'expiresAt'),
            'Required key "StampCodeDto[expiresAt]" is missing from JSON.');
        assert(json[r'expiresAt'] != null,
            'Required key "StampCodeDto[expiresAt]" has a null value in JSON.');
        assert(json.containsKey(r'merchantId'),
            'Required key "StampCodeDto[merchantId]" is missing from JSON.');
        assert(json[r'merchantId'] != null,
            'Required key "StampCodeDto[merchantId]" has a null value in JSON.');
        assert(json.containsKey(r'stamps'),
            'Required key "StampCodeDto[stamps]" is missing from JSON.');
        assert(json[r'stamps'] != null,
            'Required key "StampCodeDto[stamps]" has a null value in JSON.');
        assert(json.containsKey(r'status'),
            'Required key "StampCodeDto[status]" is missing from JSON.');
        assert(json[r'status'] != null,
            'Required key "StampCodeDto[status]" has a null value in JSON.');
        return true;
      }());

      return StampCodeDto(
        code: mapValueOfType<String>(json, r'code')!,
        expiresAt: mapDateTime(json, r'expiresAt', r'')!,
        merchantId: mapValueOfType<String>(json, r'merchantId')!,
        stamps: num.parse('${json[r'stamps']}'),
        status: StampCodeStatus.fromJson(json[r'status'])!,
      );
    }
    return null;
  }

  static List<StampCodeDto> listFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final result = <StampCodeDto>[];
    if (json is List && json.isNotEmpty) {
      for (final row in json) {
        final value = StampCodeDto.fromJson(row);
        if (value != null) {
          result.add(value);
        }
      }
    }
    return result.toList(growable: growable);
  }

  static Map<String, StampCodeDto> mapFromJson(dynamic json) {
    final map = <String, StampCodeDto>{};
    if (json is Map && json.isNotEmpty) {
      json = json.cast<String, dynamic>(); // ignore: parameter_assignments
      for (final entry in json.entries) {
        final value = StampCodeDto.fromJson(entry.value);
        if (value != null) {
          map[entry.key] = value;
        }
      }
    }
    return map;
  }

  // maps a json object with a list of StampCodeDto-objects as value to a dart map
  static Map<String, List<StampCodeDto>> mapListFromJson(
    dynamic json, {
    bool growable = false,
  }) {
    final map = <String, List<StampCodeDto>>{};
    if (json is Map && json.isNotEmpty) {
      // ignore: parameter_assignments
      json = json.cast<String, dynamic>();
      for (final entry in json.entries) {
        map[entry.key] = StampCodeDto.listFromJson(
          entry.value,
          growable: growable,
        );
      }
    }
    return map;
  }

  /// The list of required keys that must be present in a JSON.
  static const requiredKeys = <String>{
    'code',
    'expiresAt',
    'merchantId',
    'stamps',
    'status',
  };
}
